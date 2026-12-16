export interface ParsedFormVoice {
  fullName?: string;
  mobile?: string;
  otp?: string;
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const SPOKEN_DIGIT_WORDS: Record<string, string> = {
  zero: '0',
  oh: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  shunya: '0',
  ek: '1',
  do: '2',
  teen: '3',
  char: '4',
  paanch: '5',
  panch: '5',
  chhe: '6',
  saat: '7',
  aath: '8',
  nau: '9',
  'शून्य': '0',
  'जीरो': '0',
  'ज़ीरो': '0',
  'एक': '1',
  'दो': '2',
  'तीन': '3',
  'चार': '4',
  'पांच': '5',
  'पाँच': '5',
  'छह': '6',
  'छे': '6',
  'सात': '7',
  'आठ': '8',
  'नौ': '9',
};

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

function replaceSpokenDigitWords(text: string): string {
  // Only convert spoken digit words when at least 3 numeric/spoken-digit tokens appear in sequence
  // so Hindi words like "likh do" / "kar do" ("do" = give/do, NOT digit 2) are preserved cleanly!
  const tokens = text.split(/(\s+|[.,।!?-]+)/);
  const resolved = tokens.map((tok) => {
    const lower = tok.toLowerCase();
    return {
      raw: tok,
      digit: SPOKEN_DIGIT_WORDS[lower] ?? (/^\d+$/.test(tok) ? tok : null),
    };
  });

  // Mark runs of >= 3 digit-bearing non-whitespace tokens
  const isDigitIndex = new Array<boolean>(resolved.length).fill(false);
  let nonSpaceIndices: number[] = [];
  for (let i = 0; i < resolved.length; i += 1) {
    if (!/^\s+$/.test(resolved[i].raw) && resolved[i].raw !== '') {
      nonSpaceIndices.push(i);
    }
  }

  let runStart = 0;
  while (runStart < nonSpaceIndices.length) {
    if (resolved[nonSpaceIndices[runStart]].digit === null) {
      runStart += 1;
      continue;
    }
    let runEnd = runStart;
    while (
      runEnd < nonSpaceIndices.length &&
      resolved[nonSpaceIndices[runEnd]].digit !== null
    ) {
      runEnd += 1;
    }
    const digitCharsCount = nonSpaceIndices
      .slice(runStart, runEnd)
      .reduce((acc, idx) => acc + (resolved[idx].digit?.length || 0), 0);

    if (digitCharsCount >= 4) {
      for (let k = runStart; k < runEnd; k += 1) {
        isDigitIndex[nonSpaceIndices[k]] = true;
      }
    }
    runStart = runEnd;
  }

  return resolved
    .map((item, idx) => (isDigitIndex[idx] && item.digit !== null ? item.digit : item.raw))
    .join('');
}

function formatIndianMobile(rawDigits: string): string | undefined {
  let d = rawDigits;
  if (d.length === 12 && d.startsWith('91')) {
    d = d.slice(2);
  } else if (d.length === 11 && d.startsWith('0')) {
    d = d.slice(1);
  }
  if (d.length < 10) return undefined;
  const ten = d.slice(-10);
  return `${ten.slice(0, 5)} ${ten.slice(5)}`;
}

function titleCaseIfLowercaseLatin(name: string): string {
  if (!name) return name;
  // Preserve Devanagari or already mixed-case text
  if (/[^\u0000-\u024F\s.'-]/.test(name)) {
    return name;
  }
  if (name === name.toLowerCase()) {
    return name
      .split(/\s+/)
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
      .join(' ');
  }
  return name;
}

const ACTION_VERBS_PATTERN =
  'write|enter|fill|put|type|set|change|update|add|likho|likh\\s+do|likh\\s+de|likh\\s+dijiye|dalo|daalo|daal\\s+do|dal\\s+do|karo|kar\\s+do|bharo|bhar\\s+do|लिखो|लिख\\s+दो|लिख\\s+दीजिए|डालो|डाल\\s+दो|डाल\\s+दीजिए|करो|कर\\s+दो|भरो|भर\\s+दो';

export function parseVoiceFormDetails(transcript: string): ParsedFormVoice {
  const normalized = normalizeDigits(transcript).trim();
  if (!normalized) return {};

  const withSpokenDigits = replaceSpokenDigitWords(normalized);
  let working = withSpokenDigits;

  // 1. Extract explicit OTP code first (4 to 8 digits near OTP/code keywords)
  let otp: string | undefined;
  const otpIntroRegex = new RegExp(
    `(?:,?\\s*(?:and|with|also|then|or|और|तथा|एवं))?\\s*(?:please\\s+|kindly\\s+|कृपया\\s+)?(?:(?:${ACTION_VERBS_PATTERN}|my|the|मेरा|अपना|mera|apna)\\s+)*(?:o\\s*t\\s*p|otp|verification\\s+code|pin|ओटीपी|ओ\\s*टी\\s*पी|ओ\\s*टि\\s*पी)\\s*(?:code|number|no\\.?|num|कोड|नंबर|नम्बर)?\\s*(?:(?:is|to|as|hai|h|है|:|-|${ACTION_VERBS_PATTERN})\\s+)*(?:is|to|as|hai|है|:|-)?\\s*((?:\\d[\\s-]*){4,8})(?:\\s*(?:hai|है|is|${ACTION_VERBS_PATTERN}))?`,
    'giu'
  );

  working = working.replace(otpIntroRegex, (_full, capturedDigits: string) => {
    const clean = (capturedDigits || '').replace(/\D/g, '');
    if (clean.length >= 4 && clean.length <= 8 && !otp) {
      otp = clean.slice(0, 6);
    }
    return ' ';
  });

  if (!otp) {
    // Also support trailing OTP wording: e.g. "900000 OTP likho" / "900000 is OTP"
    const otpSuffixRegex = new RegExp(
      `\\b((?:\\d[\\s-]*){4,8})\\s*(?:is|hai|है)?\\s*(?:my\\s+|मेरा\\s+|mera\\s+)?(?:o\\s*t\\s*p|otp|ओटीपी|ओ\\s*टी\\s*पी)(?:\\s*(?:code|कोड))?(?:\\s+(?:${ACTION_VERBS_PATTERN}|hai|है|is))?`,
      'giu'
    );
    working = working.replace(otpSuffixRegex, (_full, capturedDigits: string) => {
      const clean = (capturedDigits || '').replace(/\D/g, '');
      if (clean.length >= 4 && clean.length <= 8 && !otp) {
        otp = clean.slice(0, 6);
      }
      return ' ';
    });
  }

  // Strip any leftover OTP phrase without digits (e.g. "write otp is")
  working = working.replace(
    new RegExp(
      `(?:^|\\s)(?:(?:${ACTION_VERBS_PATTERN}|my|the|मेरा|अपना|mera|apna)\\s+)*(?:o\\s*t\\s*p|otp|ओटीपी)(?:\\s+(?:code|कोड|is|hai|है|${ACTION_VERBS_PATTERN}))*(?=\\s|$)`,
      'giu'
    ),
    ' '
  );

  // 2. Extract mobile number if >= 10 digits remain anywhere
  let mobile: string | undefined;
  const remainingDigits = working.replace(/\D/g, '');
  if (remainingDigits.length >= 10) {
    mobile = formatIndianMobile(remainingDigits);
  }

  // 3. Remove phone/mobile clauses & digit runs so only the name portion remains
  let nameCandidate = working;

  const phoneClauseRegex = new RegExp(
    `(?:,?\\s*(?:and|with|also|then|or|और|तथा|एवं))?\\s*(?:please\\s+|kindly\\s+|कृपया\\s+)?(?:(?:${ACTION_VERBS_PATTERN}|my|the|in|मेरा|अपना|mera|apna)\\s+)*(?:mobile|phone|cell|contact|whatsapp|mob|मोबाइल|फोन|फ़ोन|नंबर|नम्बर)\\s*(?:number|no\\.?|num|नंबर|नम्बर)?\\s*(?:(?:is|to|as|hai|h|है|:|-|${ACTION_VERBS_PATTERN})\\s+)*(?:is|to|as|hai|है|:|-)?\\s*(?:\\+?91[\\s-]*)?(?:\\d[\\s-]*){7,13}(?:\\s*(?:hai|है|is|${ACTION_VERBS_PATTERN}))?`,
    'giu'
  );
  nameCandidate = nameCandidate.replace(phoneClauseRegex, ' ');

  if (mobile) {
    // Also support trailing phone phrasing ("9867000000 phone number likho") & standalone 10-digit runs
    const trailingPhoneRegex = new RegExp(
      `(?:\\+?91[\\s-]*)?(?:\\d[\\s-]*){7,13}\\s*(?:is|hai|है)?\\s*(?:in\\s+|my\\s+|मेरा\\s+|mera\\s+)?(?:mobile|phone|contact|मोबाइल|फोन|फ़ोन)?\\s*(?:number|no\\.?|नंबर|नम्बर)?(?:\\s+(?:${ACTION_VERBS_PATTERN}|hai|है|is))*`,
      'giu'
    );
    nameCandidate = nameCandidate.replace(trailingPhoneRegex, ' ');
    nameCandidate = nameCandidate.replace(/(?:\+?91[\s-]*)?(?:\d[\s-]*){7,13}/g, ' ');
  }

  // Strip standalone phone-only phrases without digits (e.g. "phone number likho")
  nameCandidate = nameCandidate
    .replace(
      new RegExp(
        `(?:^|\\s)(?:(?:${ACTION_VERBS_PATTERN}|my|the|मेरा|अपना|mera|apna)\\s+)*(?:mobile|phone|cell|contact|मोबाइल|फोन|फ़ोन)\\s*(?:number|no\\.?|नंबर|नम्बर)?(?:\\s+(?:is|to|as|hai|है|${ACTION_VERBS_PATTERN}))*(?=\\s|$)`,
        'giu'
      ),
      ' '
    )
    .trim();

  // Clean leading/trailing conjunctions and punctuation left after removing phone/OTP segments
  nameCandidate = nameCandidate
    .replace(/^(?:and|or|also|then|और|तथा|,|\.|।|:|-|\s)+/i, '')
    .replace(/(?:and|or|also|then|और|तथा|,|\.|।|:|-|\s)+$/i, '')
    .trim();

  // 4. Strip common English, Hinglish, and Hindi name-introduction prefixes
  const prefixPatterns: RegExp[] = [
    /^(?:please\s+|kindly\s+)?(?:change|update|set|fill|enter|put|write|type|add)\s+(?:in\s+)?(?:my\s+|the\s+)?(?:full\s+)?name\s*(?:to|as|is|:|-)?\s*/i,
    /^(?:please\s+|kindly\s+)?(?:write|enter|fill|put|type|set)\s+(?:down\s+)?/i,
    /^(?:my|the)\s+(?:full\s+)?name\s+(?:is|as|to|:)?\s*/i,
    /^(?:full\s+)?name\s*(?:is|to|as|:|-)?\s+/i,
    /^(?:i\s+am|i'm|this\s+is|call\s+me|myself)\s+/i,
    /^(?:कृपया\s+)?(?:लिखो|लिख\s+दो|लिख\s+दीजिए|डालो|डाल\s+दो|डाल\s+दीजिए|भरो|भर\s+दो)\s+(?:कि\s+)?/u,
    /^(?:कृपया\s+)?(?:मेरा|अपना|हमारा)\s+(?:पूरा\s+)?नाम\s*(?:बदलकर|लिखो|लिख\s+दो|डालो|डाल\s+दो|करो|कर\s+दो|है|:|-)?\s*/u,
    /^(?:पूरा\s+)?नाम\s*(?:बदलकर|लिखो|लिख\s+दो|डालो|डाल\s+दो|करो|कर\s+दो|है|:|-)?\s+/u,
    /^(?:माय|माई)\s+नेम\s+(?:इज़|इज|इस)\s+/u,
    /^(?:likho|likh\s+do|dalo|daalo|daal\s+do)\s+/i,
    /^(?:mera|apna|hamara|humara)\s+(?:pura\s+|poora\s+|full\s+)?(?:naam|name)\s*(?:hai|h|is|to|as|likho|likh\s+do|dalo|daalo|kar\s+do|:)?\s*/i,
    /^(?:pura\s+|full\s+)?(?:naam)\s*(?:hai|h|is|likho|likh\s+do|dalo|daalo|:)?\s+/i,
    /^(?:मैं|main)\s+/iu,
  ];

  // Track whether user explicitly introduced their name ("my name is ...", "मेरा नाम ...")
  let hadExplicitNameIntro = false;
  let changed = true;
  while (changed && nameCandidate) {
    changed = false;
    for (const pattern of prefixPatterns) {
      const next = nameCandidate.replace(pattern, '').trim();
      if (next !== nameCandidate) {
        nameCandidate = next;
        changed = true;
        hadExplicitNameIntro = true;
      }
    }
  }

  // 5. Strip trailing Hindi/Hinglish/English helper verbs & punctuation
  const suffixPatterns: RegExp[] = [
    /\s+(?:is\s+my\s+name|in\s+(?:full\s+)?name|as\s+(?:full\s+)?name|please)$/i,
    /\s+(?:नाम\s+लिखो|नाम\s+लिख\s+दो|नाम\s+डालो|नाम\s+कर\s+दो|नाम\s+है)$/u,
    /\s+(?:कर\s+दो|कर\s+दें|कर\s+दीजिए|बदल\s+दो|लिख\s+दो|लिख\s+दीजिए|लिखो|डाल\s+दो|डालो|करो|हूँ|हुं|हूं|है|जी)$/u,
    /\s+(?:naam\s+hai|naam\s+likho|naam\s+dalo|hai|kar\s+do|likh\s+do|likho|daalo|dalo|karo|ji)$/i,
    /[.,!?;:'"()।-]+$/u,
    /^[.,!?;:'"()।-]+/u,
  ];

  let suffixChanged = true;
  while (suffixChanged && nameCandidate) {
    suffixChanged = false;
    for (const pattern of suffixPatterns) {
      const next = nameCandidate.replace(pattern, '').trim();
      if (next !== nameCandidate) {
        nameCandidate = next;
        suffixChanged = true;
      }
    }
  }

  // Guard against stray punctuation, digits, form control words, or side chatter
  const cleanedName = nameCandidate.replace(/\s+/g, ' ').trim();
  const isFillerOnly =
    /^(?:please|ok|okay|yes|no|and|or|enter|fill|write|type|set|change|update|mobile|phone|number|name|otp|code|pin|likho|likh|dalo|daalo|bharo|bhar|kar\s+do|karo|hai|लिखो|लिख|डालो|भरो|कर\s+दो|कर\s+दें|करो|है|हाँ|नहीं|नंबर|मोबाइल|फोन|नाम|ओटीपी|कोड)$/iu.test(
      cleanedName
    );
  const looksLikeSideChatter =
    !hadExplicitNameIntro &&
    (/(?:\b(?:what|where|when|why|how|who|come|bring|eat|drink|tea|water|dinner|lunch|brother|sister|hello|wait|time|today|tomorrow|doing|likho|dalo|daalo|otp|phone|mobile|number)\b|क्या|कब|कहाँ|क्यों|कैसे|कौन|लाओ|बनाओ|खाना|पानी|चाय|सुनो|अरे|रुको|टाइम|बजे|जाओ|आओ|लिखो|डालो|नंबर|मोबाइल|ओटीपी)/iu.test(
      cleanedName
    ) ||
      cleanedName.split(/\s+/).length > 3);

  const fullName =
    cleanedName.length > 0 &&
    !/^\d+$/.test(cleanedName) &&
    !isFillerOnly &&
    !looksLikeSideChatter
      ? titleCaseIfLowercaseLatin(cleanedName)
      : undefined;

  return {
    fullName,
    mobile,
    otp,
  };
}

export interface ParsedIdentityVoice {
  aadhaar?: string;
  pan?: string;
}

export function parseVoiceIdentityDetails(transcript: string): ParsedIdentityVoice {
  const normalized = normalizeDigits(transcript).trim();
  if (!normalized) return {};

  const withDigits = replaceSpokenDigitWords(normalized);
  let aadhaar: string | undefined;
  let pan: string | undefined;

  // 1. Extract 12-digit Aadhaar number (with or without explicit Aadhaar keyword)
  const aadhaarClause = withDigits.match(
    /(?:aadhaar|aadhar|adhaar|uid|आधार)\s*(?:card|number|no\.?|नंबर|नम्बर|कार्ड)?\s*(?:is|hai|है|:|-)?\s*((?:\d[\s-]*){12})/iu
  );
  if (aadhaarClause && aadhaarClause[1]) {
    const clean = aadhaarClause[1].replace(/\D/g, '').slice(0, 12);
    if (clean.length === 12) {
      aadhaar = `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
    }
  } else {
    const standalone12 = withDigits.match(/(?:^|\D)((?:\d[\s-]*){12})(?:\D|$)/);
    if (standalone12 && standalone12[1]) {
      const clean = standalone12[1].replace(/\D/g, '');
      if (clean.length === 12) {
        aadhaar = `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
      }
    }
  }

  // 2. Extract 10-character PAN (handle spaces speech recognition puts between letters/digits)
  const panClause = withDigits.match(
    /(?:pan|पैन)\s*(?:card|number|no\.?|नंबर|नम्बर|कार्ड)?\s*(?:is|hai|है|:|-)?\s*([a-zA-Z0-9\s-]{10,20})/iu
  );
  const candidatePanSource = panClause ? panClause[1] : withDigits;
  const collapsedAlphaNum = candidatePanSource.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const strictPan = collapsedAlphaNum.match(/[A-Z]{5}\d{4}[A-Z]/);
  if (strictPan) {
    pan = strictPan[0];
  } else if (panClause && collapsedAlphaNum.length >= 10) {
    const candidateTen = collapsedAlphaNum.slice(0, 10);
    if (/[A-Z]/.test(candidateTen) && /\d/.test(candidateTen)) {
      pan = candidateTen;
    }
  }

  return { aadhaar, pan };
}

