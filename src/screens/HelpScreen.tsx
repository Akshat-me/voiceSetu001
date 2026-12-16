import React, { useState } from 'react';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';

interface HelpScreenProps {
  lang: Lang;
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onDeleteAllData: () => void;
}

const CSC_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Common+Service+Centre+near+me';

export const HelpScreen: React.FC<HelpScreenProps> = ({
  lang,
  activeSpeakerId,
  onSpeak,
  onDeleteAllData,
}) => {
  const [privacyViewOpen, setPrivacyViewOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dataDeletedBanner, setDataDeletedBanner] = useState(false);
  const t = translations[lang];

  if (privacyViewOpen) {
    return (
      <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-[28px] md:text-[30px] leading-[36px] font-bold text-light-on-surface flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[30px] text-light-primary" aria-hidden="true">
              shield
            </span>
            <span>{t.help.privacyPageTitle}</span>
          </h1>
          <SpeakerButton
            text={`${t.help.privacyPageTitle}. ${t.help.privacySummary}. ${t.help.privacyPoints.join(' ')}`}
            ariaLabel={t.help.privacyPageTitle}
            speakerId="help-privacy-page"
            isActive={activeSpeakerId === 'help-privacy-page'}
            onSpeak={onSpeak}
          />
        </div>

        <div className="rounded-2xl bg-status-match-container border-2 border-status-match p-5 flex items-start gap-3">
          <span
            className="material-symbols-outlined material-symbols-filled text-[28px] text-status-match shrink-0"
            aria-hidden="true"
          >
            verified_user
          </span>
          <p className="font-title text-[20px] leading-[28px] font-bold text-on-status-match-container">
            {t.help.privacySummary}
          </p>
        </div>

        <ul className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-5 flex flex-col gap-4">
          {t.help.privacyPoints.map((pt) => (
            <li key={pt} className="flex items-start gap-3 font-body text-[18px] leading-[26px] text-light-on-surface">
              <span
                className="material-symbols-outlined material-symbols-filled text-[24px] text-status-match shrink-0 mt-0.5"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => setPrivacyViewOpen(false)}
          className="min-h-[56px] w-full rounded-2xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform duration-100"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            arrow_back
          </span>
          <span>{t.help.backToHelp}</span>
        </button>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[30px] leading-[36px] font-bold text-light-on-surface">
          {t.help.heading}
        </h1>
        <SpeakerButton
          text={t.help.screenSpeech}
          ariaLabel={t.help.heading}
          speakerId="help-heading"
          isActive={activeSpeakerId === 'help-heading'}
          onSpeak={onSpeak}
        />
      </div>

      {dataDeletedBanner && (
        <div
          role="status"
          className="rounded-2xl bg-status-match-container border-2 border-status-match p-4 flex items-center justify-between gap-3"
        >
          <p className="font-label text-[18px] font-bold text-on-status-match-container">
            {t.help.deletedNotice}
          </p>
          <button
            type="button"
            onClick={() => setDataDeletedBanner(false)}
            aria-label={t.controls.close}
            className="min-h-[48px] min-w-[48px] rounded-full text-on-status-match-container inline-flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* 4 Big Help Buttons */}
      <section className="flex flex-col gap-4" aria-label={t.help.heading}>
        {/* 1. Call a helper (tel: link) */}
        <a
          href="tel:1800110001"
          className="min-h-[68px] w-full p-5 rounded-2xl bg-light-primary text-light-on-primary flex items-center justify-between gap-3 active:scale-[0.98] transition-transform duration-100 no-underline"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="material-symbols-outlined text-[28px] shrink-0" aria-hidden="true">
              call
            </span>
            <div className="min-w-0">
              <span className="font-title text-[20px] leading-[26px] font-bold block">
                {t.help.callHelper}
              </span>
              <span className="font-body text-[18px] leading-[24px] text-light-secondary-container block tabular-nums">
                {t.help.callNumberDisplay}
              </span>
            </div>
          </div>
          <SpeakerButton
            text={`${t.help.callHelper}. ${t.help.callNumberDisplay}`}
            ariaLabel={t.help.callHelper}
            speakerId="help-call"
            isActive={activeSpeakerId === 'help-call'}
            onSpeak={onSpeak}
            variant="dark"
          />
        </a>

        {/* 2. Find nearest CSC (Google Maps search in new tab) */}
        <a
          href={CSC_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[68px] w-full p-5 rounded-2xl bg-light-surface border-2 border-light-primary text-light-primary flex items-center justify-between gap-3 active:scale-[0.98] transition-transform duration-100 no-underline hover:bg-light-secondary-container/25"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="material-symbols-outlined text-[28px] shrink-0" aria-hidden="true">
              location_on
            </span>
            <div className="min-w-0">
              <span className="font-title text-[20px] leading-[26px] font-bold block">
                {t.help.nearestCsc}
              </span>
              <span className="font-body text-[18px] leading-[24px] text-light-on-surface-variant block">
                {t.help.nearestCscHint}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              open_in_new
            </span>
            <SpeakerButton
              text={`${t.help.nearestCsc}. ${t.help.nearestCscHint}`}
              ariaLabel={t.help.nearestCsc}
              speakerId="help-csc"
              isActive={activeSpeakerId === 'help-csc'}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>
        </a>

        {/* 3. Privacy (simple local-only + never store OTPs page) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setPrivacyViewOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setPrivacyViewOpen(true);
            }
          }}
          className="min-h-[68px] w-full p-5 rounded-2xl bg-light-surface border-2 border-light-outline-variant text-light-on-surface flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary active:scale-[0.98] transition-all duration-100"
        >
          <div className="flex items-center gap-3.5">
            <span className="material-symbols-outlined text-[28px] text-light-primary" aria-hidden="true">
              shield
            </span>
            <span className="font-title text-[20px] leading-[26px] font-bold">
              {t.help.privacy}
            </span>
          </div>
          <SpeakerButton
            text={t.help.privacy}
            ariaLabel={t.help.privacy}
            speakerId="help-privacy"
            isActive={activeSpeakerId === 'help-privacy'}
            onSpeak={onSpeak}
            variant="ghost"
            className="min-h-[56px] min-w-[56px]"
          />
        </div>

        {/* 4. Delete my data (confirm, then clear localStorage) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setDeleteDialogOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDeleteDialogOpen(true);
            }
          }}
          className="min-h-[68px] w-full p-5 rounded-2xl bg-light-error-container border-2 border-light-error text-light-on-error-container flex items-center justify-between gap-3 cursor-pointer active:scale-[0.98] transition-transform duration-100"
        >
          <div className="flex items-center gap-3.5">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              delete_forever
            </span>
            <span className="font-title text-[20px] leading-[26px] font-bold">
              {t.help.deleteData}
            </span>
          </div>
          <SpeakerButton
            text={t.help.deleteData}
            ariaLabel={t.help.deleteData}
            speakerId="help-delete"
            isActive={activeSpeakerId === 'help-delete'}
            onSpeak={onSpeak}
            variant="ghost"
            className="text-light-on-error-container min-h-[56px] min-w-[56px]"
          />
        </div>
      </section>

      {/* Delete Confirmation Dialog */}
      {deleteDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteDialogOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl md:rounded-2xl bg-light-surface border-t-2 md:border-2 border-light-outline-variant p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-light-outline-variant rounded-full mx-auto md:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[22px] font-bold text-light-on-error-container">
                {t.help.deleteSheetTitle}
              </h2>
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                aria-label={t.controls.close}
                className="min-h-[48px] min-w-[48px] rounded-full bg-light-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="font-body text-[18px] text-light-on-surface-variant">
              {t.help.deleteSheetDesc}
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="min-h-[56px] flex-1 rounded-xl border-2 border-light-outline-variant font-label text-[18px] font-bold text-light-on-surface"
              >
                {t.help.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllData();
                  setDeleteDialogOpen(false);
                  setDataDeletedBanner(true);
                }}
                className="min-h-[56px] flex-1 rounded-xl bg-light-error text-light-on-error font-label text-[18px] font-bold"
              >
                {t.help.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
