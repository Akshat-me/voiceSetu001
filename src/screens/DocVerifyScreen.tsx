import React, { useEffect, useRef, useState } from 'react';
import schemesData from '../data/schemes.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { DocRecord } from './DetailScreen';
import { SchemeDefinition } from '../utils/schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];

export interface DocVerifyVoiceAction {
  type: 'link_digilocker' | 'start_upload';
  nonce: number;
}

interface DocVerifyScreenProps {
  lang: Lang;
  schemeId: string;
  requiredDocs: DocRecord[];
  activeSpeakerId: string | null;
  voiceActionSignal?: DocVerifyVoiceAction | null;
  onSpeak: (text: string, id?: string) => void;
  onDigiLockerVerified: () => void;
  onStartUploadDocs: () => void;
}

export const DocVerifyScreen: React.FC<DocVerifyScreenProps> = ({
  lang,
  schemeId,
  requiredDocs,
  activeSpeakerId,
  voiceActionSignal,
  onSpeak,
  onDigiLockerVerified,
  onStartUploadDocs,
}) => {
  const [digiStatus, setDigiStatus] = useState<'idle' | 'verified'>('idle');
  const redirectTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);

  const t = translations[lang];
  const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
  const schemeCopy = scheme[lang] || scheme.en;

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        globalThis.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleLinkDigiLocker = () => {
    if (redirectTimerRef.current !== null) {
      globalThis.clearTimeout(redirectTimerRef.current);
    }
    setDigiStatus('verified');
    onSpeak(t.docVerify.digiVerifiedTitle, 'digilocker-verified');
    redirectTimerRef.current = globalThis.setTimeout(() => {
      redirectTimerRef.current = null;
      onDigiLockerVerified();
    }, 1100);
  };

  const handleUploadPhotosClick = () => {
    onStartUploadDocs();
  };

  useEffect(() => {
    if (!voiceActionSignal) return;
    if (voiceActionSignal.type === 'link_digilocker') {
      handleLinkDigiLocker();
    } else if (voiceActionSignal.type === 'start_upload') {
      handleUploadPhotosClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceActionSignal]);

  const docNamesLine = requiredDocs.map((d) => (d[lang] || d.en).name).join(' · ');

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
                {t.docVerify.stepLabel}
              </p>
              <h1 className="font-headline text-[24px] leading-[30px] font-bold text-light-on-surface mt-0.5">
                {schemeCopy.formTitle || schemeCopy.name}
              </h1>
            </div>
            <SpeakerButton
              text={`${t.docVerify.heading}. ${t.docVerify.screenSpeech}`}
              ariaLabel={t.docVerify.heading}
              speakerId="doc-verify-heading"
              isActive={activeSpeakerId === 'doc-verify-heading'}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface">
              {t.docVerify.chooseMethodHeading}
            </h2>

            {digiStatus === 'verified' ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl bg-status-match-container border-2 border-status-match p-5 flex flex-col gap-4"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-[36px] text-status-match shrink-0"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <div>
                    <p className="font-headline text-[22px] leading-[28px] font-bold text-on-status-match-container">
                      {t.docVerify.digiVerifiedTitle}
                    </p>
                    <p className="font-body text-[18px] leading-[24px] font-medium text-on-status-match-container mt-1">
                      {t.docVerify.digiVerifiedDesc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (redirectTimerRef.current !== null) {
                      globalThis.clearTimeout(redirectTimerRef.current);
                      redirectTimerRef.current = null;
                    }
                    onDigiLockerVerified();
                  }}
                  className="min-h-[56px] w-full px-5 py-3 rounded-xl bg-status-match text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2"
                >
                  <span>{t.docVerify.digiContinueNow}</span>
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            ) : (
              <>
                {/* Option 1: Link DigiLocker - Instant verification, zero typing needed */}
                <div className="rounded-2xl bg-light-surface-container-low border-2 border-light-primary p-4 md:p-5 flex flex-col gap-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-light-secondary-container text-light-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                        verified_user
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                          {t.docVerify.digiTitle}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-lg bg-status-match-container text-on-status-match-container font-label text-[16px] font-bold">
                          {t.docVerify.digiBadge}
                        </span>
                      </div>
                      <p className="font-body text-[18px] leading-[26px] text-light-on-surface-variant mt-1">
                        {t.docVerify.digiDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLinkDigiLocker}
                    className="min-h-[56px] w-full px-5 py-3.5 rounded-xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
                  >
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      link
                    </span>
                    <span>{t.docVerify.digiCta}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-[2px] flex-1 bg-light-outline-variant" />
                  <span className="font-label text-[18px] font-bold text-light-on-surface-variant">
                    {t.docVerify.orDivider}
                  </span>
                  <div className="h-[2px] flex-1 bg-light-outline-variant" />
                </div>

                {/* Option 2: Upload Document Photos One by One - Photo verification with option to enter/edit numbers */}
                <div className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-4 md:p-5 flex flex-col gap-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                        add_a_photo
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                          {t.docVerify.uploadTitle}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-lg bg-light-surface-container text-light-on-surface-variant font-label text-[16px] font-bold">
                          {requiredDocs.length} {t.docVerify.uploadCountWord}
                        </span>
                      </div>
                      <p className="font-body text-[18px] leading-[26px] text-light-on-surface-variant mt-1">
                        {t.docVerify.uploadDescPrefix}
                      </p>
                      <p className="font-body text-[18px] leading-[24px] font-semibold text-light-on-surface mt-1.5">
                        {docNamesLine}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleUploadPhotosClick}
                    className="min-h-[56px] w-full px-5 py-3.5 rounded-xl bg-light-surface border-2 border-light-primary text-light-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 hover:bg-light-secondary-container/40 active:scale-[0.98] transition-transform duration-100"
                  >
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>{t.docVerify.uploadCta}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};
