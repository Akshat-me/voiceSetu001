import React, { useEffect, useRef, useState } from 'react';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { DocRecord } from './DetailScreen';
import {
  analyzeUploadedDocImage,
  formatAadhaarInput,
  generateSampleDocPreviewUrl,
  normalizePanInput,
  UploadedDocEntry,
} from '../utils/schemeDocs';

export interface DocUploadVoiceAction {
  type: 'next' | 'retake';
  nonce: number;
}

interface DocUploadScreenProps {
  lang: Lang;
  docIndex: number;
  requiredDocs: DocRecord[];
  uploadedDocs: Record<string, UploadedDocEntry>;
  fullName: string;
  aadhaarNumber: string;
  panNumber: string;
  activeSpeakerId: string | null;
  voiceActionSignal?: DocUploadVoiceAction | null;
  onSpeak: (text: string, id?: string) => void;
  onSaveUploadedDoc: (entry: UploadedDocEntry) => void;
  onClearUploadedDoc: (docId: string) => void;
  onNextDoc: () => void;
  onFinishAllDocs: () => void;
  onChangeAadhaar: (val: string) => void;
  onChangePan: (val: string) => void;
}

export const DocUploadScreen: React.FC<DocUploadScreenProps> = ({
  lang,
  docIndex,
  requiredDocs,
  uploadedDocs,
  fullName,
  aadhaarNumber,
  panNumber,
  activeSpeakerId,
  voiceActionSignal,
  onSpeak,
  onSaveUploadedDoc,
  onClearUploadedDoc,
  onNextDoc,
  onFinishAllDocs,
  onChangeAadhaar,
  onChangePan,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const t = translations[lang];
  const currentDoc = requiredDocs[docIndex] || requiredDocs[0];
  const totalDocs = requiredDocs.length;
  const isLastDoc = docIndex + 1 >= totalDocs;
  const docCopy = currentDoc ? currentDoc[lang] || currentDoc.en : { name: '', subtitle: '' };
  const currentEntry = currentDoc ? uploadedDocs[currentDoc.id] : undefined;

  useEffect(() => {
    setErrorMsg(null);
  }, [docIndex]);

  const processImageSource = async (imageUrl: string, fileName: string) => {
    if (!currentDoc) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const analysis = await analyzeUploadedDocImage({
        imageUrl,
        docId: currentDoc.id,
        currentAadhaar: aadhaarNumber,
        currentPan: panNumber,
        fullName,
        lang,
      });
      onSaveUploadedDoc({
        docId: currentDoc.id,
        imageUrl,
        fileName,
        qualityStatus: analysis.qualityStatus,
        ocrSummary: analysis.ocrSummary,
        extractedAadhaar: analysis.extractedAadhaar,
        extractedPan: analysis.extractedPan,
      });

      if (currentDoc.id === 'aadhaar' && analysis.extractedAadhaar && !aadhaarNumber.trim()) {
        onChangeAadhaar(analysis.extractedAadhaar);
      }
      if (currentDoc.id === 'pan' && analysis.extractedPan && !panNumber.trim()) {
        onChangePan(analysis.extractedPan);
      }

      onSpeak(
        `${docCopy.name}. ${t.docUpload.uploadedTag}. ${analysis.ocrSummary}`,
        `doc-uploaded-${currentDoc.id}`
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void processImageSource(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUseSamplePhoto = () => {
    if (!currentDoc) return;
    const sampleUrl = generateSampleDocPreviewUrl({
      docId: currentDoc.id,
      docTitle: docCopy.name,
      fullName,
      aadhaar: aadhaarNumber,
      pan: panNumber,
    });
    void processImageSource(sampleUrl, `${currentDoc.id}-sample.svg`);
  };

  const handleRetake = () => {
    if (!currentDoc) return;
    setErrorMsg(null);
    onClearUploadedDoc(currentDoc.id);
    fileInputRef.current?.click();
  };

  const handleProceed = () => {
    if (!currentEntry) {
      setErrorMsg(t.docUpload.pleaseUploadErr);
      return;
    }
    if (isLastDoc) {
      onFinishAllDocs();
    } else {
      onNextDoc();
    }
  };

  useEffect(() => {
    if (!voiceActionSignal) return;
    if (voiceActionSignal.type === 'retake') {
      handleRetake();
    } else if (voiceActionSignal.type === 'next') {
      handleProceed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceActionSignal]);

  if (!currentDoc) {
    return null;
  }

  const progressPercent = Math.round(((docIndex + 1) / totalDocs) * 100);

  return (
    <main className="flex-1 px-4 md:px-8 pt-5 pb-8 max-w-2xl w-full mx-auto flex flex-col gap-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={t.docUpload.tapToChoose}
      />

      {/* Step Progress Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-label text-[18px] font-bold text-light-primary tabular-nums">
            {t.docUpload.stepPrefix} {docIndex + 1} {t.docUpload.stepOf} {totalDocs}
          </p>
          <span className="font-label text-[18px] font-semibold text-light-on-surface-variant tabular-nums">
            {progressPercent}%
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
          <div
            className="h-full bg-light-primary transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Single Document Card */}
      <section className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-5 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[26px] leading-[32px] font-bold text-light-on-surface">
              {docCopy.name}
            </h1>
            <p className="font-body text-[18px] leading-[26px] text-light-on-surface-variant mt-1">
              {docCopy.subtitle}
            </p>
          </div>
          <SpeakerButton
            text={`${t.docUpload.stepPrefix} ${docIndex + 1} ${t.docUpload.stepOf} ${totalDocs}. ${docCopy.name}. ${t.docUpload.askPrompt}`}
            ariaLabel={docCopy.name}
            speakerId={`doc-upload-speak-${currentDoc.id}`}
            isActive={activeSpeakerId === `doc-upload-speak-${currentDoc.id}`}
            onSpeak={onSpeak}
            variant="ghost"
            className="min-h-[56px] min-w-[56px]"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-light-error-container border-2 border-light-error px-4 py-3 font-label text-[18px] font-bold text-light-on-error-container"
          >
            {errorMsg}
          </div>
        )}

        {/* Optional Aadhaar Number Field with Photo */}
        {currentDoc.id === 'aadhaar' && (
          <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="upload-aadhaar-input"
                className="font-label text-[18px] font-bold text-light-on-surface"
              >
                {t.docUpload.aadhaarFieldLabel}
              </label>
              <SpeakerButton
                text={`${t.docUpload.aadhaarFieldLabel}: ${aadhaarNumber || t.docUpload.aadhaarPlaceholder}`}
                ariaLabel={t.docUpload.aadhaarFieldLabel}
                speakerId="upload-aadhaar-speak"
                isActive={activeSpeakerId === 'upload-aadhaar-speak'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[48px] min-w-[48px]"
              />
            </div>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-4 text-[22px] text-light-primary"
              >
                badge
              </span>
              <input
                id="upload-aadhaar-input"
                type="text"
                inputMode="numeric"
                value={aadhaarNumber}
                onChange={(e) => onChangeAadhaar(formatAadhaarInput(e.target.value))}
                placeholder={t.docUpload.aadhaarPlaceholder}
                className="min-h-[56px] w-full rounded-xl border-2 border-light-outline bg-light-surface pl-12 pr-4 py-3 font-mono text-[20px] tracking-[2px] font-bold text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
            </div>
            <p className="font-body text-[16px] leading-[22px] text-light-on-surface-variant">
              {t.docUpload.optionalFieldHint}
            </p>
          </div>
        )}

        {/* Optional PAN Number Field with Photo */}
        {currentDoc.id === 'pan' && (
          <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="upload-pan-input"
                className="font-label text-[18px] font-bold text-light-on-surface"
              >
                {t.docUpload.panFieldLabel}
              </label>
              <SpeakerButton
                text={`${t.docUpload.panFieldLabel}: ${panNumber || t.docUpload.panPlaceholder}`}
                ariaLabel={t.docUpload.panFieldLabel}
                speakerId="upload-pan-speak"
                isActive={activeSpeakerId === 'upload-pan-speak'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[48px] min-w-[48px]"
              />
            </div>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-4 text-[22px] text-light-primary"
              >
                credit_card
              </span>
              <input
                id="upload-pan-input"
                type="text"
                value={panNumber}
                onChange={(e) => onChangePan(normalizePanInput(e.target.value))}
                placeholder={t.docUpload.panPlaceholder}
                className="min-h-[56px] w-full rounded-xl border-2 border-light-outline bg-light-surface pl-12 pr-4 py-3 font-mono text-[20px] tracking-[2px] font-bold uppercase text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
            </div>
            <p className="font-body text-[16px] leading-[22px] text-light-on-surface-variant">
              {t.docUpload.optionalFieldHint}
            </p>
          </div>
        )}

        {!currentEntry ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[180px] w-full rounded-2xl border-2 border-dashed border-light-primary bg-light-surface-container-low p-6 flex flex-col items-center justify-center text-center gap-3 hover:bg-light-secondary-container/30 active:scale-[0.99] transition-all duration-100"
            >
              <div className="w-16 h-16 rounded-full bg-light-secondary-container text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
                  add_a_photo
                </span>
              </div>
              <p className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                {t.docUpload.askPrompt}
              </p>
              <span className="font-label text-[18px] font-bold text-light-primary underline">
                {t.docUpload.tapToChoose}
              </span>
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={handleUseSamplePhoto}
              className="min-h-[56px] w-full px-5 py-3 rounded-xl border-2 border-light-outline bg-light-surface text-light-on-surface font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 hover:border-light-primary active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                image
              </span>
              <span>{t.docUpload.sampleBtn}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Uploaded Image Preview */}
            <div className="rounded-2xl border-2 border-status-match bg-light-surface-container-low p-3 flex flex-col items-center gap-2">
              <img
                src={currentEntry.imageUrl}
                alt={docCopy.name}
                referrerPolicy="no-referrer"
                className="w-full max-h-[260px] object-contain rounded-xl bg-light-surface"
              />
              <div className="w-full flex items-center justify-between gap-2 px-1 pt-1">
                <span className="font-label text-[18px] font-bold text-status-match inline-flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-[22px]"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>
                    {currentEntry.qualityStatus === 'clear'
                      ? t.docUpload.qualityGood
                      : t.docUpload.qualityDark}
                  </span>
                </span>
              </div>
            </div>

            {/* Extracted Demo OCR Preview Card */}
            <div className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-1">
              <p className="font-label text-[18px] font-bold text-light-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  document_scanner
                </span>
                <span>{t.docUpload.ocrHeading}</span>
              </p>
              <p className="font-body text-[18px] leading-[26px] font-semibold text-light-on-surface">
                {currentEntry.ocrSummary}
              </p>
              <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant">
                {t.docUpload.ocrHint}
              </p>
            </div>

            {/* Retake & Next Buttons */}
            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={handleProceed}
                className="min-h-[56px] w-full px-6 py-4 rounded-2xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
              >
                <span>{isLastDoc ? t.docUpload.finishBtn : t.docUpload.nextBtn}</span>
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {isLastDoc ? 'fact_check' : 'arrow_forward'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRetake}
                className="min-h-[56px] w-full px-5 py-3 rounded-xl border-2 border-light-outline bg-light-surface text-light-on-surface font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 hover:border-light-primary active:scale-[0.98] transition-transform duration-100"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  refresh
                </span>
                <span>{t.docUpload.retakeBtn}</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
};
