import React, { useEffect, useState } from 'react';
import schemesData from '../data/schemes.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { DocRecord } from './DetailScreen';
import { UploadedDocEntry } from '../utils/schemeDocs';
import { SchemeDefinition } from '../utils/schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];

export interface FinalSubmitVoiceAction {
  type: 'submit';
  nonce: number;
}

interface FinalSubmitScreenProps {
  lang: Lang;
  schemeId: string;
  fullName: string;
  mobile: string;
  aadhaarNumber: string;
  panNumber: string;
  verificationMethod: 'digilocker' | 'upload';
  requiredDocs: DocRecord[];
  uploadedDocs: Record<string, UploadedDocEntry>;
  activeSpeakerId: string | null;
  voiceActionSignal?: FinalSubmitVoiceAction | null;
  onSpeak: (text: string, id?: string) => void;
  onEditDetails: () => void;
  onAddSevenDayTask: (schemeId: string) => void;
  onBackHome: () => void;
}

export const FinalSubmitScreen: React.FC<FinalSubmitScreenProps> = ({
  lang,
  schemeId,
  fullName,
  mobile,
  aadhaarNumber,
  panNumber,
  verificationMethod,
  requiredDocs,
  uploadedDocs,
  activeSpeakerId,
  voiceActionSignal,
  onSpeak,
  onEditDetails,
  onAddSevenDayTask,
  onBackHome,
}) => {
  const [submitted, setSubmitted] = useState(false);

  const t = translations[lang];
  const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
  const schemeCopy = scheme[lang] || scheme.en;

  const displayAadhaar =
    verificationMethod === 'digilocker'
      ? t.finalReview.digiAadhaarValue
      : aadhaarNumber.trim()
      ? aadhaarNumber
      : uploadedDocs.aadhaar?.extractedAadhaar || t.finalReview.photoAadhaarVerified;

  const displayPan =
    verificationMethod === 'digilocker'
      ? t.finalReview.digiPanValue
      : panNumber.trim()
      ? panNumber
      : uploadedDocs.pan?.extractedPan || t.finalReview.photoPanVerified;


  const handleFinalSubmit = () => {
    setSubmitted(true);
    onSpeak(t.fillForm.successTitle, 'form-submitted-demo');
  };

  useEffect(() => {
    if (!voiceActionSignal || submitted) return;
    if (voiceActionSignal.type === 'submit') {
      handleFinalSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceActionSignal]);

  const footerNote = (
    <footer className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-4 py-3 flex items-start gap-2.5">
      <span
        className="material-symbols-outlined text-[22px] text-light-on-surface-variant shrink-0 mt-0.5"
        aria-hidden="true"
      >
        info
      </span>
      <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant">
        {t.fillForm.footerNote}
      </p>
    </footer>
  );

  if (submitted) {
    return (
      <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-2xl w-full mx-auto flex flex-col gap-6">
        <section className="rounded-2xl bg-status-match-container border-2 border-status-match p-6 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-status-match text-light-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-[28px] leading-[34px] font-bold text-on-status-match-container">
              {t.fillForm.successTitle}
            </h1>
            <SpeakerButton
              text={`${t.fillForm.successTitle}. ${schemeCopy.name}. ${t.fillForm.successDesc}`}
              ariaLabel={t.fillForm.successTitle}
              speakerId="demo-success"
              isActive={activeSpeakerId === 'demo-success'}
              onSpeak={onSpeak}
              variant="ghost"
              className="text-on-status-match-container min-h-[56px] min-w-[56px]"
            />
          </div>
          <p className="font-body text-[18px] leading-[26px] font-medium text-on-status-match-container">
            {t.fillForm.successDesc}
          </p>
        </section>

        <section className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
            <span className="font-label text-[18px] font-bold text-light-on-surface-variant">
              {t.fillForm.portalHeader}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg bg-light-secondary-container text-light-primary font-label text-[18px] font-bold">
              {t.fillForm.demoBadge}
            </span>
          </div>
          <p className="font-title text-[20px] font-bold text-light-on-surface">
            {schemeCopy.formTitle || schemeCopy.name}
          </p>
          <p className="font-body text-[18px] text-light-on-surface">
            {t.fillForm.fullNameLabel}: <strong>{fullName}</strong>
          </p>
          <p className="font-body text-[18px] text-light-on-surface tabular-nums">
            {t.fillForm.mobileLabel}: <strong>{mobile}</strong>
          </p>
          <p className="font-body text-[18px] text-light-on-surface tabular-nums">
            {t.finalReview.aadhaarLabel}: <strong>{displayAadhaar}</strong>
          </p>
          <p className="font-body text-[18px] text-light-on-surface tabular-nums">
            {t.finalReview.panLabel}: <strong>{displayPan}</strong>
          </p>
          <p className="font-body text-[18px] font-semibold text-status-match">
            {verificationMethod === 'digilocker'
              ? t.finalReview.digiVerifiedMethod
              : t.finalReview.uploadedMethod}
          </p>
        </section>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onAddSevenDayTask(scheme.id)}
            className="min-h-[56px] w-full px-6 py-4 rounded-2xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              event_available
            </span>
            <span>{t.fillForm.addSevenDayBtn}</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[56px] w-full px-5 py-3 rounded-2xl border-2 border-light-outline bg-light-surface text-light-on-surface font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform duration-100"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              home
            </span>
            <span>{t.fillForm.backHomeBtn}</span>
          </button>
        </div>

        {footerNote}
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 md:px-8 pt-5 pb-8 max-w-2xl w-full mx-auto flex flex-col gap-5">
      <section className="rounded-2xl bg-light-surface border-2 border-light-outline-variant overflow-hidden flex flex-col">
        <header className="bg-light-surface-container-low border-b-2 border-light-outline-variant px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[24px] text-light-primary shrink-0" aria-hidden="true">
              account_balance
            </span>
            <span className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
              {t.fillForm.portalHeader}
            </span>
          </div>
          <span className="px-3 py-1 rounded-xl bg-status-partial-container border border-status-partial text-on-status-partial-container font-label text-[18px] leading-[22px] font-bold shrink-0">
            {t.fillForm.demoBadge}
          </span>
        </header>

        <div className="p-4 md:p-5 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-label text-[18px] font-semibold text-light-primary">
                {t.finalReview.stepLabel}
              </p>
              <h1 className="font-headline text-[24px] leading-[30px] font-bold text-light-on-surface mt-0.5">
                {schemeCopy.formTitle || schemeCopy.name}
              </h1>
            </div>
            <SpeakerButton
              text={`${t.finalReview.heading}. ${fullName}. ${mobile}. ${t.finalReview.aadhaarLabel} ${displayAadhaar}. ${t.finalReview.panLabel} ${displayPan}.`}
              ariaLabel={t.finalReview.heading}
              speakerId="final-review-heading"
              isActive={activeSpeakerId === 'final-review-heading'}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>

          {/* All User Input Details */}
          <section className="rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3">
            <h2 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
              {t.finalReview.applicantSection}
            </h2>

            <div className="flex flex-col gap-2.5 divide-y divide-light-outline-variant">
              <div className="pt-1 flex flex-col gap-0.5">
                <span className="font-label text-[18px] text-light-on-surface-variant">
                  {t.fillForm.fullNameLabel}
                </span>
                <span className="font-title text-[20px] font-bold text-light-on-surface">
                  {fullName}
                </span>
              </div>

              <div className="pt-2.5 flex flex-col gap-0.5">
                <span className="font-label text-[18px] text-light-on-surface-variant">
                  {t.fillForm.mobileLabel}
                </span>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[20px] font-bold text-light-on-surface tabular-nums">
                    {mobile}
                  </span>
                  <span className="font-label text-[18px] font-bold text-status-match">
                    {t.finalReview.otpVerifiedTag}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 flex flex-col gap-0.5">
                <span className="font-label text-[18px] text-light-on-surface-variant">
                  {t.finalReview.aadhaarLabel}
                </span>
                <span className="font-mono text-[20px] font-bold text-light-on-surface tabular-nums">
                  {displayAadhaar}
                </span>
              </div>

              <div className="pt-2.5 flex flex-col gap-0.5">
                <span className="font-label text-[18px] text-light-on-surface-variant">
                  {t.finalReview.panLabel}
                </span>
                <span className="font-mono text-[20px] font-bold text-light-on-surface tabular-nums">
                  {displayPan}
                </span>
              </div>
            </div>
          </section>

          {/* Verified Documents Section */}
          <section className="flex flex-col gap-3">
            <h2 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
              {t.finalReview.docsSection}
            </h2>

            {verificationMethod === 'digilocker' ? (
              <div className="rounded-2xl bg-status-match-container border-2 border-status-match p-4 flex items-start gap-3">
                <span
                  className="material-symbols-outlined material-symbols-filled text-[28px] text-status-match shrink-0"
                  aria-hidden="true"
                >
                  verified
                </span>
                <div>
                  <p className="font-title text-[20px] leading-[26px] font-bold text-on-status-match-container">
                    {t.finalReview.digiVerifiedMethod}
                  </p>
                  <p className="font-body text-[18px] leading-[24px] text-on-status-match-container mt-0.5">
                    {t.finalReview.digiVerifiedSub}
                  </p>
                </div>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {requiredDocs.map((doc) => {
                  const docCopy = doc[lang] || doc.en;
                  const entry = uploadedDocs[doc.id];
                  return (
                    <li
                      key={doc.id}
                      className="rounded-2xl bg-light-surface border-2 border-status-match p-3.5 flex items-center gap-3.5"
                    >
                      {entry ? (
                        <img
                          src={entry.imageUrl}
                          alt={docCopy.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-light-outline-variant shrink-0 bg-light-surface-container-low"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-light-surface-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[26px] text-light-primary" aria-hidden="true">
                            description
                          </span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                            {docCopy.name}
                          </p>
                          <span className="font-label text-[18px] font-bold text-status-match">
                            {t.docUpload.uploadedTag}
                          </span>
                        </div>
                        {entry?.ocrSummary && (
                          <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant mt-0.5">
                            {entry.ocrSummary}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Submit & Edit Buttons */}
          <div className="pt-1 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleFinalSubmit}
              className="min-h-[56px] w-full px-6 py-4 rounded-2xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                send
              </span>
              <span>{t.finalReview.submitFinalBtn}</span>
            </button>

            <button
              type="button"
              onClick={onEditDetails}
              className="min-h-[56px] w-full px-5 py-3 rounded-xl border-2 border-light-outline bg-light-surface text-light-on-surface font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:border-light-primary active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                edit
              </span>
              <span>{t.finalReview.editBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {footerNote}
    </main>
  );
};
