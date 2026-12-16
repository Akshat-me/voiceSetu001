import { ScreenId, TabId } from '../components/AppShell';
import { QuestionItem } from '../screens/QuestionScreen';
import { SchemeDefinition } from './schemeMatcher';

export type VoiceCommandResult =
  | { type: 'ignore' }
  | { type: 'stop_speaking' }
  | { type: 'repeat' }
  | { type: 'go_back' }
  | { type: 'switch_lang'; lang: 'hi' | 'en' }
  | { type: 'navigate_tab'; tab: TabId }
  | { type: 'open_documents' }
  | { type: 'category'; categoryId: string }
  | { type: 'answer_option'; questionId: string; optionId: string }
  | { type: 'results_toggle_why_not' }
  | { type: 'select_scheme'; schemeId: string }
  | { type: 'detail_fill_form' }
  | { type: 'detail_save_task' }
  | { type: 'form_send_otp' }
  | { type: 'form_allow_otp' }
  | { type: 'form_submit' }
  | { type: 'form_fill_fields' }
  | { type: 'doc_link_digilocker' }
  | { type: 'doc_start_upload' }
  | { type: 'doc_fill_identity' }
  | { type: 'doc_upload_next' }
  | { type: 'doc_upload_retake' }
  | { type: 'final_submit_form' };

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

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पांच': 5,
  'पाँच': 5,
  'छह': 6,
  'छे': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
};

const FILLER_PHRASES = [
  'arey bhai',
  'arre bhai',
  'arey yaar',
  'arre yaar',
  'you know',
  'i mean',
  'wait a second',
  'wait a minute',
  'hold on',
  'one second',
  'one minute',
  'just a moment',
  'excuse me',
  'thank you',
  'haan ji',
  'ek minute',
  'ek second',
  'अरे भाई',
  'अरे यार',
  'एक मिनट',
  'एक सेकंड',
  'क्या कहते हैं',
  'हाँ जी',
];

const SINGLE_FILLER_TOKENS = new Set([
  'um',
  'umm',
  'uh',
  'uhh',
  'erm',
  'ah',
  'oh',
  'hm',
  'hmm',
  'hmmm',
  'like',
  'literally',
  'basically',
  'actually',
  'well',
  'so',
  'hey',
  'hi',
  'hello',
  'bro',
  'brother',
  'sister',
  'sir',
  'madam',
  'ok',
  'okay',
  'alright',
  'wait',
  'please',
  'kindly',
  'thanks',
  'sorry',
  'arey',
  'arre',
  'bhai',
  'bhaiya',
  'yaar',
  'suno',
  'suniye',
  'dekho',
  'dekhiye',
  'accha',
  'achha',
  'matlab',
  'ruko',
  'zara',
  'toh',
  'chalo',
  'ji',
  'अरे',
  'सुनो',
  'सुनिए',
  'देखो',
  'देखिए',
  'अच्छा',
  'मतलब',
  'यार',
  'भाई',
  'भैया',
  'बहन',
  'दीदी',
  'जी',
  'हम्म',
  'रुको',
  'रुकिए',
  'ज़रा',
  'जरा',
  'तो',
  'वो',
  'चलो',
  'ओए',
  'अबे',
  'हाँ',
]);

function normalizeText(raw: string): string {
  return raw
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch)
    .toLowerCase()
    .replace(/[.,!?;:'"()।|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripConversationalFillers(raw: string): string {
  let text = normalizeText(raw);
  if (!text) return '';

  for (const phrase of FILLER_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'giu'), ' ');
  }

  const tokens = text
    .split(/\s+/)
    .filter((tok) => tok && !SINGLE_FILLER_TOKENS.has(tok));

  return tokens.join(' ').trim();
}

export function isLikelyTtsEcho(transcript: string, spokenText: string): boolean {
  if (!spokenText) return false;
  const normTranscript = normalizeText(transcript);
  const normSpoken = normalizeText(spokenText);
  if (!normTranscript || !normSpoken) return false;

  const words = normTranscript.split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    return false;
  }

  // Check if any 4-consecutive-word chunk matches the active TTS sentence verbatim
  for (let i = 0; i <= words.length - 4; i += 1) {
    const windowPhrase = words.slice(i, i + 4).join(' ');
    if (normSpoken.includes(windowPhrase)) {
      return true;
    }
  }
  return false;
}

function hasTerm(text: string, term: string): boolean {
  const cleanTerm = term.toLowerCase().trim();
  if (!cleanTerm) return false;
  // Pure ASCII short/medium keywords use word boundaries so "no" does not match "know"
  if (/^[a-z0-9\s.-]+$/.test(cleanTerm)) {
    const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(text);
  }
  return ` ${text} `.includes(` ${cleanTerm} `) || text.includes(cleanTerm);
}

function anyTerm(text: string, terms: string[]): boolean {
  return terms.some((t) => hasTerm(text, t));
}

function extractNumbers(text: string): number[] {
  const nums: number[] = [];
  const digitMatches = text.match(/\d+(?:\.\d+)?/g);
  if (digitMatches) {
    for (const m of digitMatches) {
      const val = parseFloat(m);
      if (!Number.isNaN(val)) nums.push(val);
    }
  }
  for (const word of text.split(/\s+/)) {
    if (word in NUMBER_WORDS) {
      nums.push(NUMBER_WORDS[word]);
    }
  }
  return nums;
}

function matchCategoryFromText(text: string): string | null {
  // Check health before insurance so "health insurance" / "स्वास्थ्य बीमा" maps cleanly to health
  const healthTerms = [
    'health',
    'healthcare',
    'medical',
    'hospital',
    'doctor',
    'medicine',
    'medicines',
    'ayushman',
    'treatment',
    'illness',
    'maternity',
    'pregnant',
    'swasthya',
    'swasth',
    'ilaj',
    'ilaaj',
    'dawai',
    'dava',
    'aspatal',
    'sehat',
    'स्वास्थ्य',
    'सेहत',
    'अस्पताल',
    'इलाज',
    'दवाई',
    'दवा',
    'आयुष्मान',
    'डॉक्टर',
    'बीमारी',
    'गर्भवती',
  ];
  if (anyTerm(text, healthTerms)) return 'health';

  const farmingTerms = [
    'farming',
    'farmer',
    'farmers',
    'farm',
    'agriculture',
    'crop',
    'crops',
    'kisan',
    'kisaan',
    'pm kisan',
    'kheti',
    'fasal',
    'zameen',
    'khet',
    'tractor',
    'खेती',
    'किसान',
    'फसल',
    'ज़मीन',
    'जमीन',
    'खेत',
    'कृषि',
    'सिंचाई',
  ];
  if (anyTerm(text, farmingTerms)) return 'farming';

  const examTerms = [
    'exam',
    'exams',
    'examination',
    'entrance',
    'scholarship',
    'student',
    'study',
    'college',
    'admission',
    'pariksha',
    'padhai',
    'chhatravritti',
    'ssc',
    'परीक्षा',
    'इम्तिहान',
    'पढ़ाई',
    'छात्रवृत्ति',
    'स्कॉलरशिप',
    'दाखिला',
    'एडमिशन',
  ];
  if (anyTerm(text, examTerms)) return 'exam';

  const insuranceTerms = [
    'insurance',
    'lic',
    'bima',
    'beema',
    'policy',
    'life cover',
    'suraksha',
    'pmsby',
    'बीमा',
    'एलआईसी',
    'पॉलिसी',
    'सुरक्षा',
    'जीवन बीमा',
  ];
  if (anyTerm(text, insuranceTerms)) return 'insurance';

  const pensionTerms = [
    'pension',
    'old age',
    'senior citizen',
    'retirement',
    'atal pension',
    'vridha',
    'budhapa',
    'पेंशन',
    'वृद्धावस्था',
    'बुढ़ापा',
    'बुजुर्ग',
    'रिटायरमेंट',
  ];
  if (anyTerm(text, pensionTerms)) return 'pension';

  const jobTerms = [
    'job',
    'jobs',
    'employment',
    'rozgar',
    'rojgar',
    'naukri',
    'skill',
    'training',
    'career',
    'नौकरी',
    'रोज़गार',
    'रोजगार',
    'कौशल',
    'ट्रेनिंग',
  ];
  if (anyTerm(text, jobTerms)) return 'jobs';

  // Generic "exam form" mention only when user clearly says "exam form" / "परीक्षा फॉर्म" (handled above)
  if (hasTerm(text, 'exam form') || hasTerm(text, 'परीक्षा फॉर्म')) return 'exam';

  return null;
}

function matchQuestionAnswer(
  rawText: string,
  cleanedText: string,
  question: QuestionItem
): string | null {
  const combined = `${rawText} ${cleanedText}`.trim();

  // 1. Skip / Don't know
  const skipTerms = [
    'skip',
    'not sure',
    'dont know',
    "don't know",
    'unsure',
    'next question',
    'pass',
    'pata nahi',
    'nahi pata',
    'maloom nahi',
    'chhodo',
    'chhoro',
    'पता नहीं',
    'मालूम नहीं',
    'छोड़ें',
    'छोड़ दो',
    'छोड़',
    'आगे बढ़ो',
  ];
  if (anyTerm(combined, skipTerms)) {
    return 'skipped';
  }

  // 2. Ordinal option selection ("first option", "option two", "पहला", "दूसरा")
  const ordinalMap: Array<{ index: number; terms: string[] }> = [
    { index: 0, terms: ['first', '1st', 'option one', 'option 1', 'पहला', 'पहली'] },
    { index: 1, terms: ['second', '2nd', 'option two', 'option 2', 'दूसरा', 'दूसरी'] },
    { index: 2, terms: ['third', '3rd', 'option three', 'option 3', 'तीसरा', 'तीसरी'] },
    { index: 3, terms: ['fourth', '4th', 'option four', 'option 4', 'चौथा', 'चौथी'] },
  ];
  for (const ord of ordinalMap) {
    if (ord.index < question.options.length && anyTerm(combined, ord.terms)) {
      return question.options[ord.index].id;
    }
  }

  // 3. Explicit Yes / No ONLY when this question has yes/no options
  const yesOpt = question.options.find((o) => o.id === 'yes');
  const noOpt = question.options.find((o) => o.id === 'no');
  if (yesOpt && noOpt) {
    const negTerms = [
      'no',
      'nope',
      'not yet',
      'dont have',
      "don't have",
      'do not have',
      'no bank',
      'no aadhaar',
      'not right now',
      'nahi',
      'nahin',
      'na',
      'nahi hai',
      'mere paas nahi',
      'नहीं',
      'नही',
      'नहीं है',
      'मेरे पास नहीं',
      'अभी नहीं',
    ];
    const posTerms = [
      'yes',
      'yeah',
      'yep',
      'sure',
      'correct',
      'definitely',
      'i have',
      'we have',
      'got it',
      'want',
      'haan',
      'ha',
      'han',
      'ji haan',
      'bilkul',
      'mere paas hai',
      'khata hai',
      'aadhaar hai',
      'chahiye',
      'हाँ',
      'हां',
      'हैं',
      'बिल्कुल',
      'जरूर',
      'मेरे पास है',
      'बैंक खाता है',
      'आधार है',
      'चाहिए',
    ];
    if (anyTerm(combined, negTerms)) return noOpt.id;
    if (anyTerm(combined, posTerms)) return yesOpt.id;
  }

  // 4. Smart numeric & natural language handling per question ID
  const numbers = extractNumbers(combined);

  if (question.id === 'land_size') {
    if (
      anyTerm(combined, [
        'less than',
        'below',
        'under',
        'small',
        'marginal',
        'bigha',
        'बीघा',
        'कम',
        'छोटी',
        'छोटा',
      ])
    ) {
      return 'lt_2_5';
    }
    if (anyTerm(combined, ['more than', 'above', 'greater', 'large', 'big', 'ज़्यादा', 'ज्यादा', 'अधिक', 'बड़ी'])) {
      return 'gt_5';
    }
    if (numbers.length > 0) {
      const val = numbers[0];
      if (val < 2.5) return 'lt_2_5';
      if (val <= 5) return '2_5_to_5';
      return 'gt_5';
    }
  }

  if (question.id === 'state') {
    const stateAliases: Record<string, string[]> = {
      karnataka: ['karnataka', 'bengaluru', 'bangalore', 'mysore', 'mysuru', 'hubli', 'कर्नाटक', 'बेंगलुरु'],
      uttar_pradesh: ['uttar pradesh', 'up', 'lucknow', 'varanasi', 'kanpur', 'agra', 'noida', 'उत्तर प्रदेश', 'यूपी', 'लखनऊ'],
      maharashtra: ['maharashtra', 'mumbai', 'pune', 'nagpur', 'nashik', 'महाराष्ट्र', 'मुंबई', 'पुणे'],
      other: [
        'other',
        'another',
        'different',
        'else',
        'bihar',
        'rajasthan',
        'madhya pradesh',
        'mp',
        'gujarat',
        'delhi',
        'haryana',
        'punjab',
        'tamil nadu',
        'kerala',
        'west bengal',
        'odisha',
        'assam',
        'jharkhand',
        'अन्य',
        'दूसरा',
        'बिहार',
        'राजस्थान',
        'मध्य प्रदेश',
        'गुजरात',
        'दिल्ली',
        'हरियाणा',
        'पंजाब',
      ],
    };
    for (const opt of question.options) {
      const aliases = stateAliases[opt.id] || [];
      if (anyTerm(combined, aliases)) {
        return opt.id;
      }
    }
  }

  if (question.id === 'age_group') {
    if (anyTerm(combined, ['family', 'whole family', 'everyone', 'परिवार', 'पूरा परिवार', 'सबके लिए'])) {
      const fam = question.options.find((o) => o.id === 'family');
      if (fam) return fam.id;
    }
    if (anyTerm(combined, ['mother', 'pregnant', 'expectant', 'maternity', 'गर्भवती', 'माँ', 'महिला'])) {
      const mom = question.options.find((o) => o.id === 'mother');
      if (mom) return mom.id;
    }
    if (anyTerm(combined, ['senior', 'elder', 'elderly', 'old', 'budhapa', 'बुज़ुर्ग', 'बुजुर्ग', 'वृद्ध'])) {
      const seniorOpt =
        question.options.find((o) => o.id === '70_plus' || o.id === '60_plus' || o.id === '51_to_70');
      if (seniorOpt) return seniorOpt.id;
    }
    if (numbers.length > 0) {
      const age = numbers[0];
      if (age < 18 && question.options.some((o) => o.id === 'under_18')) return 'under_18';
      if (age >= 70 && question.options.some((o) => o.id === '70_plus')) return '70_plus';
      if (age >= 60 && question.options.some((o) => o.id === '60_plus')) return '60_plus';
      if (age >= 51 && age <= 70 && question.options.some((o) => o.id === '51_to_70')) return '51_to_70';
      if (age >= 41 && age <= 59 && question.options.some((o) => o.id === '41_to_59')) return '41_to_59';
      if (age >= 36 && age <= 60 && question.options.some((o) => o.id === '36_to_60')) return '36_to_60';
      if (age >= 18 && age <= 35 && question.options.some((o) => o.id === '18_to_35')) return '18_to_35';
      if (age >= 18 && age <= 40 && question.options.some((o) => o.id === '18_to_40')) return '18_to_40';
      if (age >= 18 && age <= 50 && question.options.some((o) => o.id === '18_to_50')) return '18_to_50';
      if (age > 35 && question.options.some((o) => o.id === 'above_35')) return 'above_35';
      const fallbackOther = question.options.find((o) => o.id === 'other');
      if (fallbackOther) return fallbackOther.id;
    }
  }

  if (question.id === 'income_band') {
    if (numbers.length > 0) {
      let lakhs = numbers[0];
      // If user said e.g. 100000 or 200000 instead of 1 or 2 lakh
      if (lakhs >= 10000) {
        lakhs = lakhs / 100000;
      }
      if (lakhs < 2.5) {
        const lowOpt = question.options.find((o) => o.id === 'lt_2_5l' || o.id === 'lt_2l');
        if (lowOpt) return lowOpt.id;
      }
      if (lakhs <= 5) {
        const midOpt = question.options.find((o) => o.id === '2_5_to_5l' || o.id === '2_to_5l');
        if (midOpt) return midOpt.id;
      }
      const highOpt = question.options.find((o) => o.id === 'gt_5l');
      if (highOpt) return highOpt.id;
    }
  }

  // 5. Direct option label & keyword matching
  const matchedOpt = question.options.find((o) => {
    const enLabel = normalizeText(o.label.en);
    const hiLabel = normalizeText(o.label.hi);
    return (
      hasTerm(combined, enLabel) ||
      hasTerm(combined, hiLabel) ||
      o.keywords.some((kw) => hasTerm(combined, kw))
    );
  });

  return matchedOpt ? matchedOpt.id : null;
}

export function interpretVoiceAlternatives(
  alternatives: string[],
  context: {
    screen: ScreenId;
    currentQuestion?: QuestionItem;
    visibleSchemes?: SchemeDefinition[];
  }
): VoiceCommandResult {
  for (const rawAlt of alternatives) {
    const rawNorm = normalizeText(rawAlt);
    const cleaned = stripConversationalFillers(rawAlt);
    const candidate = cleaned || rawNorm;
    if (!candidate || candidate.length < 2) {
      continue;
    }

    // 1. Global language switching
    if (
      anyTerm(candidate, [
        'speak in hindi',
        'switch to hindi',
        'change to hindi',
        'hindi mein',
        'hindi language',
        'हिंदी में',
        'हिन्दी में',
        'भाषा हिंदी',
      ])
    ) {
      return { type: 'switch_lang', lang: 'hi' };
    }
    if (
      anyTerm(candidate, [
        'speak in english',
        'switch to english',
        'change to english',
        'english mein',
        'अंग्रेजी में',
        'अंग्रेज़ी में',
        'इंग्लिश में',
      ])
    ) {
      return { type: 'switch_lang', lang: 'en' };
    }

    // 2. Global audio & navigation controls
    if (
      anyTerm(candidate, [
        'stop speaking',
        'stop talking',
        'stop reading',
        'stop audio',
        'stop',
        'be quiet',
        'quiet',
        'shut up',
        'mute',
        'pause',
        'chup',
        'band karo',
        'awaz band',
        'aawaz band',
        'आवाज़ बंद',
        'आवाज बंद',
        'बोलना बंद',
        'चुप',
        'चुप रहो',
        'बंद करो',
      ])
    ) {
      return { type: 'stop_speaking' };
    }

    if (
      anyTerm(candidate, [
        'repeat',
        'say again',
        'speak again',
        'read again',
        'listen again',
        'dobara',
        'phir se bolo',
        'दोबारा',
        'फिर से बोलो',
        'फिर से पढ़ो',
        'सुनाओ',
      ])
    ) {
      return { type: 'repeat' };
    }

    if (
      anyTerm(candidate, [
        'go back',
        'previous page',
        'previous screen',
        'piche',
        'peeche',
        'wapas',
        'पीछे',
        'पिछला',
        'वापस जाओ',
      ])
    ) {
      return { type: 'go_back' };
    }

    // Check Tasks BEFORE generic Jobs ("मेरे काम" vs "नौकरी / काम")
    if (
      anyTerm(candidate, [
        'my tasks',
        'open tasks',
        'show tasks',
        'show my tasks',
        'task list',
        'deadlines',
        'reminders',
        'mere kaam',
        'mere kam',
        'मेरे काम',
        'काम दिखाओ',
        'काम की सूची',
      ])
    ) {
      return { type: 'navigate_tab', tab: 'tasks' };
    }

    if (
      anyTerm(candidate, [
        'my documents',
        'documents',
        'document checklist',
        'papers checklist',
        'show papers',
        'kagaz',
        'kaagaz',
        'dastavez',
        'कागज़',
        'कागज़ात',
        'कागज',
        'दस्तावेज़',
      ])
    ) {
      return { type: 'open_documents' };
    }

    if (
      anyTerm(candidate, [
        'help page',
        'open help',
        'need help',
        'call helper',
        'nearest csc',
        'privacy',
        'madad',
        'sahayata',
        'मदद',
        'सहायता',
      ])
    ) {
      return { type: 'navigate_tab', tab: 'help' };
    }

    if (
      anyTerm(candidate, [
        'go home',
        'home page',
        'main menu',
        'start over',
        'home screen',
        'मुख्य पेज',
        'होम पेज',
        'होम पर',
        'शुरू से',
      ])
    ) {
      return { type: 'navigate_tab', tab: 'ask' };
    }

    // 3. Screen-specific commands
    if (context.screen === 'question' && context.currentQuestion) {
      const answerId = matchQuestionAnswer(rawNorm, candidate, context.currentQuestion);
      if (answerId) {
        return {
          type: 'answer_option',
          questionId: context.currentQuestion.id,
          optionId: answerId,
        };
      }
    }

    if (context.screen === 'results') {
      if (anyTerm(candidate, ['show why not', 'hide why not', 'why not', 'क्यों नहीं'])) {
        return { type: 'results_toggle_why_not' };
      }

      const SCHEME_ALIASES: Record<string, string[]> = {
        'pm-kisan': [
          'pm kisan',
          'pm-kisan',
          'samman nidhi',
          'kisan samman',
          'पीएम किसान',
          'पी एम किसान',
          'सम्मान निधि',
          'किसान सम्मान',
        ],
        'fasal-bima': [
          'fasal bima',
          'fasal beema',
          'crop insurance',
          'crop cover',
          'फसल बीमा',
        ],
        kcc: [
          'kcc',
          'kisan credit card',
          'credit card',
          'केसीसी',
          'किसान क्रेडिट कार्ड',
          'क्रेडिट कार्ड',
        ],
        'small-farmer-bonus': [
          'input grant',
          'seed grant',
          'small farmer',
          'fertilizer grant',
          'बीज सहायता',
          'लघु किसान',
          'खाद सहायता',
        ],
        'up-scholarship': [
          'post matric',
          'scholarship',
          'tuition fee',
          'छात्रवृत्ति',
          'पोस्ट मैट्रिक',
          'स्कॉलरशिप',
        ],
        'ssc-fee-waiver': [
          'ssc',
          'fee waiver',
          'fee exemption',
          'एसएससी',
          'शुल्क छूट',
        ],
        pmsby: [
          'pmsby',
          'suraksha bima',
          'suraksha beema',
          'accident protection',
          'सुरक्षा बीमा',
        ],
        'lic-verify': [
          'lic',
          'policy bond',
          'bond verification',
          'एलआईसी',
          'पॉलिसी बॉन्ड',
          'पॉलिसी',
        ],
        ignoaps: [
          'ignoaps',
          'old age pension',
          'senior citizen pension',
          'वृद्धावस्था पेंशन',
          'वृद्धा पेंशन',
        ],
        'atal-pension': [
          'atal pension',
          'apy',
          'अटल पेंशन',
          'एपीवाई',
        ],
        mgnrega: [
          'mgnrega',
          'manrega',
          'nrega',
          'narega',
          'job card',
          'मनरेगा',
          'नरेगा',
          'जॉब कार्ड',
        ],
        pmkvy: [
          'pmkvy',
          'kaushal vikas',
          'skill training',
          'कौशल विकास',
        ],
        ayushman: [
          'ayushman',
          'ayushman bharat',
          'pm jay',
          'pm-jay',
          'golden card',
          'आयुष्मान',
          'आयुष्मान भारत',
        ],
        janaushadhi: [
          'jan aushadhi',
          'janaushadhi',
          'aushadhi',
          'generic medicine',
          'जन औषधि',
          'औषधि केंद्र',
        ],
      };

      const schemes = context.visibleSchemes || [];
      for (const s of schemes) {
        const enName = normalizeText(s.en.name);
        const hiName = normalizeText(s.hi.name);
        const aliases = SCHEME_ALIASES[s.id] || [];
        if (
          hasTerm(candidate, enName) ||
          hasTerm(candidate, hiName) ||
          hasTerm(candidate, s.id.replace(/-/g, ' ')) ||
          anyTerm(candidate, aliases)
        ) {
          return { type: 'select_scheme', schemeId: s.id };
        }
      }

      // Token fallback: match if user says any distinctive 4+ char word from a scheme's EN/HI title
      const GENERIC_SCHEME_WORDS = new Set([
        'yojana',
        'scheme',
        'form',
        'card',
        'state',
        'grant',
        'bima',
        'pension',
        'exam',
        'verify',
        'verification',
        'india',
        'bharat',
        'योजना',
        'फॉर्म',
        'कार्ड',
        'राज्य',
        'बीमा',
        'पेंशन',
        'जांच',
      ]);
      for (const s of schemes) {
        const tokens = `${normalizeText(s.en.name)} ${normalizeText(s.hi.name)}`
          .split(/\s+/)
          .filter((w) => w.length >= 4 && !GENERIC_SCHEME_WORDS.has(w));
        if (tokens.some((tok) => hasTerm(candidate, tok))) {
          return { type: 'select_scheme', schemeId: s.id };
        }
      }

      if (schemes.length > 0 && anyTerm(candidate, ['first', '1st', 'number one', 'पहला', 'पहली', 'नंबर एक'])) {
        return { type: 'select_scheme', schemeId: schemes[0].id };
      }
      if (schemes.length > 1 && anyTerm(candidate, ['second', '2nd', 'number two', 'दूसरा', 'दूसरी', 'नंबर दो'])) {
        return { type: 'select_scheme', schemeId: schemes[1].id };
      }
      if (schemes.length > 2 && anyTerm(candidate, ['third', '3rd', 'number three', 'तीसरा', 'तीसरी', 'नंबर तीन'])) {
        return { type: 'select_scheme', schemeId: schemes[2].id };
      }
      if (schemes.length > 3 && anyTerm(candidate, ['fourth', '4th', 'number four', 'चौथा', 'चौथी', 'नंबर चार'])) {
        return { type: 'select_scheme', schemeId: schemes[3].id };
      }
    }

    if (context.screen === 'detail') {
      const wantsFillForm =
        /\b(?:fill|open|start|complete|do)\s+(?:out\s+|up\s+|in\s+)?(?:the\s+|this\s+|my\s+|a\s+)?(?:form|application)\b/i.test(
          candidate
        ) ||
        /(?:फॉर्म|फार्म|आवेदन|form|application)\s*(?:को\s*)?(?:भर|भरो|भरें|भरना|खोल|खोलो|शुरू|करो|करें|करना|bhar|bharo|bharna|kholo)/iu.test(
          candidate
        ) ||
        /(?:भर\s*दो|भर\s*दीजिए|भर\s*देना|भर\s*दो\s*ना|bhar\s*do|bhar\s*de|bhar\s*dijiye)/iu.test(
          candidate
        ) ||
        anyTerm(candidate, [
          'fill form',
          'fill the form',
          'fill out the form',
          'fill out form',
          'fill up the form',
          'fill my form',
          'fill this form',
          'fill the form with me',
          'apply',
          'apply now',
          'start form',
          'open form',
          'फॉर्म भरो',
          'फॉर्म भर दो',
          'फॉर्म भर दीजिए',
          'फॉर्म भरना है',
          'फॉर्म भरें',
          'मेरे साथ फॉर्म भरें',
          'आवेदन करो',
          'आवेदन करें',
          'form भर दो',
          'form bhar do',
        ]);

      if (wantsFillForm) {
        return { type: 'detail_fill_form' };
      }
      if (
        anyTerm(candidate, [
          'save',
          'save to tasks',
          'add to tasks',
          'bookmark',
          'सेव करो',
          'काम में सेव',
          'जोड़ो',
        ])
      ) {
        return { type: 'detail_save_task' };
      }
    }

    if (context.screen === 'fill-form') {
      const hasOtpDigitsInSpeech = /\b\d{4,8}\b/.test(candidate.replace(/[\s-]+/g, ''));
      if (anyTerm(candidate, ['send otp', 'get otp', 'ओटीपी भेजो', 'otp भेजो'])) {
        return { type: 'form_send_otp' };
      }
      if (
        !hasOtpDigitsInSpeech &&
        anyTerm(candidate, ['allow otp', 'allow', 'fill otp', 'अनुमति दो', 'अलाउ'])
      ) {
        return { type: 'form_allow_otp' };
      }
      if (anyTerm(candidate, ['submit form', 'submit', 'continue', 'next', 'जमा करो', 'फॉर्म जमा', 'आगे बढ़ो'])) {
        return { type: 'form_submit' };
      }
      // On fill-form, defer to smart form parser (name, mobile, and spoken OTP)
      return { type: 'form_fill_fields' };
    }

    if (context.screen === 'doc-verify') {
      if (
        anyTerm(candidate, [
          'digilocker',
          'digi locker',
          'link digilocker',
          'verify digilocker',
          'डिजिलॉकर',
          'डिजीलॉकर',
          'लिंक करो',
        ])
      ) {
        return { type: 'doc_link_digilocker' };
      }
      if (
        anyTerm(candidate, [
          'upload',
          'upload photo',
          'upload photos',
          'upload docs',
          'upload documents',
          'take photo',
          'अपलोड',
          'फोटो अपलोड',
          'कागज़ अपलोड',
        ])
      ) {
        return { type: 'doc_start_upload' };
      }
    }

    if (context.screen === 'doc-upload') {
      if (
        anyTerm(candidate, [
          'retake',
          're take',
          'change photo',
          'change image',
          'another photo',
          'दोबारा',
          'फिर से फोटो',
          'फोटो बदलो',
        ])
      ) {
        return { type: 'doc_upload_retake' };
      }
      if (
        anyTerm(candidate, [
          'next',
          'next document',
          'next doc',
          'looks good',
          'continue',
          'submit',
          'अगला',
          'आगे बढ़ो',
          'सही है',
        ])
      ) {
        return { type: 'doc_upload_next' };
      }
      return { type: 'doc_fill_identity' };
    }

    if (context.screen === 'final-review') {
      if (
        anyTerm(candidate, [
          'submit',
          'submit form',
          'confirm',
          'final submit',
          'जमा करो',
          'फॉर्म जमा',
          'अंतिम फॉर्म',
        ])
      ) {
        return { type: 'final_submit_form' };
      }
    }

    // 4. Category navigation (works on Home and as quick switch on any non-question/non-form screen)
    const matchedCat = matchCategoryFromText(candidate);
    if (matchedCat) {
      return { type: 'category', categoryId: matchedCat };
    }
  }

  return { type: 'ignore' };
}
