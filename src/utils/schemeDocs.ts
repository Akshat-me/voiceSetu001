import schemesData from '../data/schemes.json';
import { Lang } from '../components/AppShell';
import { DocRecord } from '../screens/DetailScreen';
import { SchemeDefinition } from './schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];

export interface UploadedDocEntry {
  docId: string;
  imageUrl: string;
  fileName: string;
  qualityStatus: 'clear' | 'dark';
  ocrSummary: string;
  extractedAadhaar?: string;
  extractedPan?: string;
}

export function formatAadhaarInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 12);
  const parts: string[] = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
}

export function normalizePanInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
}

export function isValidAadhaarDigits(aadhaar: string): boolean {
  return aadhaar.replace(/\D/g, '').length === 12;
}

export function isValidPanFormat(pan: string): boolean {
  return /^[A-Z]{5}\d{4}[A-Z]$/.test(normalizePanInput(pan));
}

export function getRequiredDocsForApplication(
  schemeId: string,
  allDocuments: DocRecord[]
): DocRecord[] {
  const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
  const orderedIds: string[] = [];
  const pushUnique = (id: string) => {
    if (!orderedIds.includes(id)) {
      orderedIds.push(id);
    }
  };

  pushUnique('aadhaar');
  pushUnique('pan');
  for (const reqId of scheme.requiredDocIds || []) {
    pushUnique(reqId);
  }

  return orderedIds
    .map((id) => allDocuments.find((doc) => doc.id === id))
    .filter((doc): doc is DocRecord => Boolean(doc));
}

function measureImageBrightness(imageUrl: string): Promise<'clear' | 'dark'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      resolve('clear');
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('clear');
          return;
        }
        ctx.drawImage(img, 0, 0, 48, 48);
        const { data } = ctx.getImageData(0, 0, 48, 48);
        let total = 0;
        const pixels = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        const avg = pixels > 0 ? total / pixels : 150;
        resolve(avg < 42 ? 'dark' : 'clear');
      } catch {
        resolve('clear');
      }
    };
    img.onerror = () => resolve('clear');
    img.src = imageUrl;
  });
}

export async function analyzeUploadedDocImage(params: {
  imageUrl: string;
  docId: string;
  currentAadhaar: string;
  currentPan: string;
  fullName: string;
  lang: Lang;
}): Promise<{
  qualityStatus: 'clear' | 'dark';
  ocrSummary: string;
  extractedAadhaar?: string;
  extractedPan?: string;
}> {
  const { imageUrl, docId, currentAadhaar, currentPan, fullName, lang } = params;
  const qualityStatus = await measureImageBrightness(imageUrl);
  const safeName = fullName.trim() || (lang === 'hi' ? 'रमेश कुमार' : 'Ramesh Kumar');

  if (docId === 'aadhaar') {
    const aadhaarVal = isValidAadhaarDigits(currentAadhaar)
      ? formatAadhaarInput(currentAadhaar)
      : '4123 5678 9012';
    return {
      qualityStatus,
      extractedAadhaar: aadhaarVal,
      ocrSummary:
        lang === 'hi'
          ? `नाम: ${safeName} · आधार: ${aadhaarVal}`
          : `Name: ${safeName} · Aadhaar: ${aadhaarVal}`,
    };
  }

  if (docId === 'pan') {
    const panVal = isValidPanFormat(currentPan)
      ? normalizePanInput(currentPan)
      : 'ABCDE1234F';
    return {
      qualityStatus,
      extractedPan: panVal,
      ocrSummary:
        lang === 'hi'
          ? `नाम: ${safeName} · पैन: ${panVal}`
          : `Name: ${safeName} · PAN: ${panVal}`,
    };
  }

  if (docId === 'passbook') {
    return {
      qualityStatus,
      ocrSummary:
        lang === 'hi'
          ? `खाता: XXXX 4821 · IFSC: SBIN0001245`
          : `Account: XXXX 4821 · IFSC: SBIN0001245`,
    };
  }

  if (docId === 'land-record') {
    return {
      qualityStatus,
      ocrSummary:
        lang === 'hi'
          ? `खाता संख्या: 142 · क्षेत्रफल: 2.1 एकड़`
          : `Khata No: 142 · Area: 2.1 Acres`,
    };
  }

  if (docId === 'income-cert') {
    return {
      qualityStatus,
      ocrSummary:
        lang === 'hi'
          ? `प्रमाण पत्र: INC-2026-8841 · वार्षिक आय < ₹2.5 लाख`
          : `Cert No: INC-2026-8841 · Annual Income < Rs. 2.5L`,
    };
  }

  if (docId === 'lic-bond') {
    return {
      qualityStatus,
      ocrSummary:
        lang === 'hi'
          ? `पॉलिसी नंबर: 284910442 · सक्रिय`
          : `Policy No: 284910442 · Active`,
    };
  }

  return {
    qualityStatus,
    ocrSummary:
      lang === 'hi'
        ? `दस्तावेज़ सत्यापित (${safeName})`
        : `Document details verified (${safeName})`,
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateSampleDocPreviewUrl(params: {
  docId: string;
  docTitle: string;
  fullName: string;
  aadhaar: string;
  pan: string;
}): string {
  const { docId, docTitle, fullName, aadhaar, pan } = params;
  const displayName = escapeXml(fullName.trim() || 'Ramesh Kumar');
  const displayTitle = escapeXml(docTitle);
  const accent =
    docId === 'aadhaar'
      ? '#1B5E20'
      : docId === 'pan'
      ? '#1D4ED8'
      : '#0F766E';

  const detailLine =
    docId === 'aadhaar'
      ? escapeXml(isValidAadhaarDigits(aadhaar) ? formatAadhaarInput(aadhaar) : '4123 5678 9012')
      : docId === 'pan'
      ? escapeXml(isValidPanFormat(pan) ? normalizePanInput(pan) : 'ABCDE1234F')
      : docId === 'passbook'
      ? 'A/C XXXX 4821 · SBIN0001245'
      : docId === 'land-record'
      ? 'Khata 142 · 2.1 Acres'
      : docId === 'income-cert'
      ? 'INC-2026-8841 · Below Rs. 2.5L'
      : 'SAMPLE DOCUMENT PREVIEW';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="340" viewBox="0 0 560 340">
  <rect width="560" height="340" rx="20" fill="#F8FAF8" stroke="${accent}" stroke-width="4"/>
  <rect width="560" height="68" rx="18" fill="${accent}"/>
  <rect y="50" width="560" height="18" fill="${accent}"/>
  <text x="28" y="42" font-family="sans-serif" font-size="22" font-weight="bold" fill="#FFFFFF">${displayTitle}</text>
  <rect x="28" y="96" width="110" height="132" rx="12" fill="#E5ECE6" stroke="#9FB3A2" stroke-width="2"/>
  <circle cx="83" cy="142" r="24" fill="#8EA692"/>
  <path d="M48 206 C48 180 118 180 118 206" fill="#8EA692"/>
  <text x="164" y="130" font-family="sans-serif" font-size="16" fill="#526055">HOLDER NAME</text>
  <text x="164" y="160" font-family="sans-serif" font-size="24" font-weight="bold" fill="#172119">${displayName}</text>
  <text x="164" y="204" font-family="sans-serif" font-size="16" fill="#526055">DOCUMENT ID</text>
  <text x="164" y="236" font-family="monospace" font-size="24" font-weight="bold" fill="${accent}">${detailLine}</text>
  <rect x="28" y="264" width="504" height="46" rx="10" fill="#ECF3ED"/>
  <text x="280" y="293" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold" fill="${accent}">DEMO SAMPLE IMAGE PREVIEW</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
