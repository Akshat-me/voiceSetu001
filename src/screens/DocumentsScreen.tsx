import React, { useState } from 'react';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { DocRecord } from './DetailScreen';

interface DocumentsScreenProps {
  lang: Lang;
  documents: DocRecord[];
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onToggleDocument: (docId: string) => void;
}

export const DocumentsScreen: React.FC<DocumentsScreenProps> = ({
  lang,
  documents,
  activeSpeakerId,
  onSpeak,
  onToggleDocument,
}) => {
  const [digiPopupOpen, setDigiPopupOpen] = useState(false);
  const t = translations[lang];

  return (
    <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[30px] leading-[36px] font-bold text-light-on-surface">
          {t.documents.heading}
        </h1>
        <span className="font-label text-[18px] font-semibold text-light-on-surface-variant tabular-nums">
          {documents.filter((d) => d.ready).length} / {documents.length} {t.documents.readyCountWord}
        </span>
      </div>

      {/* Checklist of Common Papers */}
      <ul className="flex flex-col gap-3">
        {documents.map((doc) => {
          const docCopy = doc[lang] || doc.en;
          const statusWord = doc.ready ? t.documents.readyLabel : t.documents.neededLabel;
          const speakLine = `${docCopy.name}. ${statusWord}. ${docCopy.subtitle}`;

          return (
            <li key={doc.id}>
              <div
                role="checkbox"
                aria-checked={doc.ready}
                tabIndex={0}
                onClick={() => onToggleDocument(doc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleDocument(doc.id);
                  }
                }}
                className={`min-h-[64px] rounded-2xl bg-light-surface border-2 p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary active:scale-[0.99] transition-all duration-100 ${
                  doc.ready ? 'border-status-match' : 'border-light-outline-variant'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[30px] shrink-0 ${
                      doc.ready
                        ? 'material-symbols-filled text-status-match'
                        : 'text-light-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {doc.ready ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                        {docCopy.name}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg font-label text-[18px] leading-[22px] font-bold ${
                          doc.ready
                            ? 'bg-status-match-container text-on-status-match-container'
                            : 'bg-light-surface-container text-light-on-surface-variant'
                        }`}
                      >
                        {statusWord}
                      </span>
                    </div>
                    <p className="font-body text-[18px] leading-[24px] font-medium text-light-on-surface-variant mt-0.5">
                      {docCopy.subtitle}
                    </p>
                  </div>
                </div>
                <SpeakerButton
                  text={speakLine}
                  ariaLabel={`Listen ${docCopy.name}`}
                  speakerId={`doc-item-${doc.id}`}
                  isActive={activeSpeakerId === `doc-item-${doc.id}`}
                  onSpeak={onSpeak}
                  variant="ghost"
                  className="min-h-[56px] min-w-[56px]"
                />
              </div>
            </li>
          );
        })}
      </ul>

      {/* DigiLocker Card: Lock icon, Coming soon badge, info popup only */}
      <section
        role="button"
        tabIndex={0}
        onClick={() => setDigiPopupOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setDigiPopupOpen(true);
          }
        }}
        aria-haspopup="dialog"
        className="rounded-2xl bg-light-surface-container-low border-2 border-light-outline-variant p-5 flex flex-col gap-3 cursor-pointer hover:border-light-primary active:scale-[0.99] transition-all duration-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-light-secondary-container text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                lock
              </span>
            </div>
            <div className="min-w-0 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                  {t.documents.digiTitle}
                </h2>
                <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-xl bg-light-secondary-container text-light-primary font-label text-[18px] leading-[22px] font-bold">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    schedule
                  </span>
                  <span>{t.documents.digiBadge}</span>
                </span>
              </div>
              <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface-variant">
                {t.documents.digiText}
              </p>
            </div>
          </div>

          <SpeakerButton
            text={`${t.documents.digiTitle}. ${t.documents.digiBadge}. ${t.documents.digiText}`}
            ariaLabel={t.documents.digiTitle}
            speakerId="doc-digilocker"
            isActive={activeSpeakerId === 'doc-digilocker'}
            onSpeak={onSpeak}
            variant="ghost"
            className="min-h-[56px] min-w-[56px]"
          />
        </div>
      </section>

      {/* Small DigiLocker Info Popup */}
      {digiPopupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="digilocker-popup-title"
          onClick={() => setDigiPopupOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-light-surface border-2 border-light-outline-variant p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[26px] text-light-primary" aria-hidden="true">
                  lock
                </span>
                <h2
                  id="digilocker-popup-title"
                  className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface"
                >
                  {t.documents.digiPopupTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDigiPopupOpen(false)}
                aria-label={t.controls.close}
                className="min-h-[48px] min-w-[48px] rounded-full bg-light-surface-container-low inline-flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="font-body text-[18px] leading-[26px] text-light-on-surface">
              {t.documents.digiPopupBody}
            </p>
            <button
              type="button"
              onClick={() => setDigiPopupOpen(false)}
              className="min-h-[56px] w-full rounded-xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold"
            >
              {t.controls.close}
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
