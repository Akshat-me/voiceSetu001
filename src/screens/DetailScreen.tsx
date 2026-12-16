import React from 'react';
import schemesData from '../data/schemes.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { evaluateScheme, SchemeDefinition, SchemeMatchState } from '../utils/schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];

export interface DocRecord {
  id: string;
  ready: boolean;
  urgent: boolean;
  en: { name: string; subtitle: string };
  hi: { name: string; subtitle: string };
}

interface DetailScreenProps {
  lang: Lang;
  schemeId: string;
  answers: Record<string, string>;
  documents: DocRecord[];
  isSavedToTasks: boolean;
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onViewAllDocuments: () => void;
  onToggleDocument: (docId: string) => void;
  onFillForm: () => void;
  onSaveToTasks: (schemeId: string) => void;
}

const MATCH_BOX_STYLES: Record<
  SchemeMatchState,
  { container: string; text: string; icon: string }
> = {
  matches: {
    container: 'bg-status-match-container border-status-match',
    text: 'text-on-status-match-container',
    icon: 'check_circle',
  },
  need_answers: {
    container: 'bg-status-partial-container border-status-partial',
    text: 'text-on-status-partial-container',
    icon: 'help',
  },
  paper_needed: {
    container: 'bg-status-paper-container border-status-paper',
    text: 'text-on-status-paper-container',
    icon: 'description',
  },
  not_for_you: {
    container: 'bg-light-surface-container border-light-outline',
    text: 'text-light-on-surface',
    icon: 'info',
  },
};

export const DetailScreen: React.FC<DetailScreenProps> = ({
  lang,
  schemeId,
  answers,
  documents,
  isSavedToTasks,
  activeSpeakerId,
  onSpeak,
  onViewAllDocuments,
  onToggleDocument,
  onFillForm,
  onSaveToTasks,
}) => {
  const t = translations[lang];
  const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
  const evaluated = evaluateScheme(scheme, answers, documents);
  const copy = scheme[lang] || scheme.en;
  const requiredDocIds = scheme.requiredDocIds || [];
  const requiredDocs = documents.filter((d) => requiredDocIds.includes(d.id));
  const steps = copy.steps || [];

  const boxStyle = MATCH_BOX_STYLES[evaluated.state];
  const statusWord = t.results.statuses[evaluated.state];
  const matchHeading =
    evaluated.state === 'matches'
      ? t.detail.whyMatch
      : evaluated.state === 'need_answers'
      ? t.detail.whyNeedAnswersTitle
      : evaluated.state === 'paper_needed'
      ? t.detail.whyPaperTitle
      : t.detail.whyNotTitle;
  const matchDescription =
    evaluated.state === 'not_for_you' ? copy.whyNot || copy.whyMatch : copy.whyMatch;

  return (
    <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-6">
      {/* Scheme Banner */}
      <section className="rounded-2xl bg-light-primary text-light-on-primary p-5 md:p-6 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-headline text-[26px] leading-[32px] font-bold text-light-on-primary">
            {copy.name}
          </h1>
          <SpeakerButton
            text={`${copy.name}. ${copy.benefit}. ${copy.summary}`}
            ariaLabel={`Listen ${copy.name}`}
            speakerId="detail-banner"
            isActive={activeSpeakerId === 'detail-banner'}
            onSpeak={onSpeak}
            variant="dark"
          />
        </div>
        <p className="font-display text-[32px] md:text-[36px] leading-[40px] font-bold text-light-on-primary tabular-nums">
          {copy.benefit}
        </p>
        <p className="font-body text-[18px] leading-[26px] font-medium text-light-secondary-container">
          {copy.summary}
        </p>
      </section>

      {/* Why you match / rule check card */}
      <section className={`rounded-2xl border-2 p-4 md:p-5 flex flex-col gap-2 ${boxStyle.container}`}>
        <div className="flex items-center justify-between gap-2">
          <h2
            className={`font-title text-[20px] leading-[26px] font-bold flex items-center gap-2 ${boxStyle.text}`}
          >
            <span
              className="material-symbols-outlined material-symbols-filled text-[24px]"
              aria-hidden="true"
            >
              {boxStyle.icon}
            </span>
            <span>
              {statusWord} — {matchHeading}
            </span>
          </h2>
          <SpeakerButton
            text={`${statusWord}. ${matchHeading}. ${matchDescription}`}
            ariaLabel={matchHeading}
            speakerId="detail-match"
            isActive={activeSpeakerId === 'detail-match'}
            onSpeak={onSpeak}
            variant="ghost"
            className={`${boxStyle.text} min-h-[56px] min-w-[56px]`}
          />
        </div>
        <p className={`font-body text-[18px] leading-[26px] font-medium ${boxStyle.text}`}>
          {matchDescription}
        </p>
      </section>

      {/* Papers needed */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface">
            {t.detail.papersNeeded}
          </h2>
          <button
            type="button"
            onClick={onViewAllDocuments}
            className="min-h-[56px] px-3 font-label text-[18px] font-bold text-light-primary underline rounded-xl hover:bg-light-secondary-container/40 whitespace-nowrap shrink-0"
          >
            {t.detail.viewAll}
          </button>
        </div>

        <ul className="flex flex-col gap-3">
          {requiredDocs.map((doc) => {
            const docCopy = doc[lang];
            const statusText = doc.ready ? t.detail.readyTag : t.detail.missingTag;

            return (
              <li key={doc.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onToggleDocument(doc.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleDocument(doc.id);
                    }
                  }}
                  className={`min-h-[56px] rounded-2xl bg-light-surface border-2 p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary transition-colors duration-100 ${
                    doc.ready ? 'border-light-outline-variant' : 'border-status-paper'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`material-symbols-outlined material-symbols-filled text-[28px] shrink-0 ${
                        doc.ready ? 'text-status-match' : 'text-status-paper'
                      }`}
                      aria-hidden="true"
                    >
                      {doc.ready ? 'check_circle' : 'cancel'}
                    </span>
                    <div className="min-w-0">
                      <span className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface block">
                        {docCopy.name}
                      </span>
                      <span className="font-body text-[18px] leading-[24px] text-light-on-surface-variant block">
                        {statusText}
                      </span>
                    </div>
                  </div>
                  <SpeakerButton
                    text={`${docCopy.name}. ${statusText}`}
                    ariaLabel={`Listen ${docCopy.name}`}
                    speakerId={`detail-doc-${doc.id}`}
                    isActive={activeSpeakerId === `detail-doc-${doc.id}`}
                    onSpeak={onSpeak}
                    variant="ghost"
                    className="min-h-[56px] min-w-[56px]"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Steps */}
      {steps.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface">
              {t.detail.stepsTitle}
            </h2>
            <SpeakerButton
              text={`${t.detail.stepsTitle}. ${steps.join('. ')}`}
              ariaLabel={t.detail.stepsTitle}
              speakerId="detail-steps"
              isActive={activeSpeakerId === 'detail-steps'}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>

          <ol className="flex flex-col gap-3">
            {steps.map((stepText, idx) => (
              <li
                key={idx}
                className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-4 flex items-start gap-4"
              >
                <span className="w-10 h-10 rounded-xl bg-light-secondary-container text-light-primary font-label text-[20px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {idx + 1}
                </span>
                <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface pt-1">
                  {stepText}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Mandatory Disclaimer */}
      <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface-variant text-center">
        {t.results.govDisclaimer}
      </p>

      {/* Two Action Buttons */}
      <div className="pt-1 flex flex-col gap-3">
        <button
          type="button"
          onClick={onFillForm}
          className="min-h-[56px] w-full px-6 py-4 rounded-2xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            edit_document
          </span>
          <span>{t.detail.fillFormCta}</span>
        </button>

        <button
          type="button"
          onClick={() => onSaveToTasks(scheme.id)}
          className={`min-h-[56px] w-full px-6 py-4 rounded-2xl border-2 font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 active:scale-[0.98] transition-all duration-100 ${
            isSavedToTasks
              ? 'bg-status-match-container border-status-match text-on-status-match-container'
              : 'bg-light-surface border-light-primary text-light-primary hover:bg-light-secondary-container/40'
          }`}
        >
          <span className="material-symbols-outlined material-symbols-filled text-[24px]" aria-hidden="true">
            {isSavedToTasks ? 'bookmark_added' : 'bookmark_add'}
          </span>
          <span>{isSavedToTasks ? t.detail.savedToTasks : t.detail.saveToTasks}</span>
        </button>
      </div>
    </main>
  );
};
