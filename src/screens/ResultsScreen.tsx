import React, { useState } from 'react';
import schemesData from '../data/schemes.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { DocRecord } from './DetailScreen';
import {
  buildResultsNarration,
  EvaluatedScheme,
  evaluateScheme,
  getSchemeCategoryId,
  SchemeDefinition,
  SchemeMatchState,
  sortEvaluatedSchemes,
} from '../utils/schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];

interface ResultsScreenProps {
  lang: Lang;
  categoryId: string;
  answers: Record<string, string>;
  documents: DocRecord[];
  activeSpeakerId: string | null;
  showNotForYou?: boolean;
  onToggleShowNotForYou?: () => void;
  onSpeak: (text: string, id?: string) => void;
  onSelectScheme: (schemeId: string) => void;
}

const STATE_ORDER: Record<SchemeMatchState, number> = {
  matches: 0,
  need_answers: 1,
  paper_needed: 2,
  not_for_you: 3,
};

const STATE_STYLE: Record<
  SchemeMatchState,
  { bar: string; badge: string; icon: string }
> = {
  matches: {
    bar: 'bg-status-match',
    badge: 'bg-status-match-container text-on-status-match-container',
    icon: 'check_circle',
  },
  need_answers: {
    bar: 'bg-status-partial',
    badge: 'bg-status-partial-container text-on-status-partial-container',
    icon: 'help',
  },
  paper_needed: {
    bar: 'bg-status-paper',
    badge: 'bg-status-paper-container text-on-status-paper-container',
    icon: 'description',
  },
  not_for_you: {
    bar: 'bg-light-outline',
    badge: 'bg-light-surface-container text-light-on-surface-variant',
    icon: 'info',
  },
};

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  lang,
  categoryId,
  answers,
  documents,
  activeSpeakerId,
  showNotForYou: controlledShowNotForYou,
  onToggleShowNotForYou,
  onSpeak,
  onSelectScheme,
}) => {
  const [internalShowNotForYou, setInternalShowNotForYou] = useState(false);
  const showNotForYou =
    controlledShowNotForYou !== undefined ? controlledShowNotForYou : internalShowNotForYou;
  const setShowNotForYou = () => {
    if (onToggleShowNotForYou) onToggleShowNotForYou();
    else setInternalShowNotForYou((v) => !v);
  };
  const t = translations[lang];

  const evaluated: EvaluatedScheme[] = sortEvaluatedSchemes(
    SCHEMES_LIST.filter((s) => getSchemeCategoryId(s) === categoryId).map((s) =>
      evaluateScheme(s, answers, documents)
    )
  );

  const visibleSchemes = evaluated.filter((item) => item.state !== 'not_for_you');
  const hiddenSchemes = evaluated.filter((item) => item.state === 'not_for_you');

  const headingText =
    visibleSchemes.length > 0
      ? `${visibleSchemes.length} ${t.results.matchesCountSuffix}`
      : t.results.emptyShown;

  const fullResultsSpeech = buildResultsNarration(evaluated, lang, t.results);

  const renderSchemeCard = (item: EvaluatedScheme) => {
    const { scheme, state } = item;
    const style = STATE_STYLE[state];
    const copy = scheme[lang] || scheme.en;
    const statusWord = t.results.statuses[state];
    const reasonText = state === 'not_for_you' ? copy.whyNot || copy.whyMatch : null;
    const speakLine = `${copy.name}. ${copy.benefit}. ${statusWord}. ${reasonText || ''}`;

    return (
      <div
        key={scheme.id}
        role="button"
        tabIndex={0}
        onClick={() => onSelectScheme(scheme.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectScheme(scheme.id);
          }
        }}
        className="rounded-2xl bg-light-surface border-2 border-light-outline-variant overflow-hidden flex items-stretch hover:border-light-primary active:scale-[0.99] transition-all duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/30"
      >
        {/* Color edge always paired with icon + word */}
        <div className={`w-3.5 shrink-0 ${style.bar}`} aria-hidden="true" />
        <div className="flex-1 p-4 md:p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-label text-[18px] leading-[22px] font-bold ${style.badge}`}
            >
              <span
                className="material-symbols-outlined material-symbols-filled text-[22px]"
                aria-hidden="true"
              >
                {style.icon}
              </span>
              <span>{statusWord}</span>
            </span>
            <SpeakerButton
              text={speakLine}
              ariaLabel={`Listen ${copy.name}`}
              speakerId={`res-${scheme.id}`}
              isActive={activeSpeakerId === `res-${scheme.id}`}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>

          <div>
            <h2 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface">
              {copy.name}
            </h2>
            <p
              className={`font-body text-[18px] leading-[26px] font-medium tabular-nums mt-1 ${
                state === 'matches'
                  ? 'text-light-primary font-semibold'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {copy.benefit}
            </p>
            {reasonText && (
              <p className="font-body text-[18px] leading-[26px] text-light-on-surface-variant mt-2 pt-2 border-t border-light-outline-variant">
                {reasonText}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[28px] md:text-[30px] leading-[36px] font-bold text-light-on-surface tabular-nums">
          {headingText}
        </h1>
        <SpeakerButton
          text={fullResultsSpeech}
          ariaLabel={t.results.listenResultsAria}
          speakerId="results-heading"
          isActive={activeSpeakerId === 'results-heading'}
          onSpeak={onSpeak}
        />
      </div>

      {/* Mandatory Government Final Decision Note */}
      <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-4 py-3 flex items-center gap-3">
        <span
          className="material-symbols-outlined text-[22px] text-light-on-surface-variant shrink-0"
          aria-hidden="true"
        >
          account_balance
        </span>
        <p className="font-body text-[18px] leading-[24px] font-medium text-light-on-surface">
          {t.results.govDisclaimer}
        </p>
      </div>

      {/* Visible Schemes (matches, need_answers, paper_needed) */}
      <div className="flex flex-col gap-4">
        {visibleSchemes.map(renderSchemeCard)}
      </div>

      {/* Hidden not_for_you schemes behind "Show why not" toggle */}
      {hiddenSchemes.length > 0 && (
        <div className="pt-2 flex flex-col gap-4">
          <button
            type="button"
            onClick={setShowNotForYou}
            className="min-h-[56px] w-full rounded-2xl border-2 border-light-outline bg-light-surface px-5 py-3 font-label text-[18px] font-bold text-light-primary inline-flex items-center justify-center gap-2 hover:bg-light-secondary-container/30 active:scale-[0.98] transition-transform duration-100"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {showNotForYou ? 'expand_less' : 'expand_more'}
            </span>
            <span>
              {showNotForYou ? t.results.hideWhyNot : t.results.showWhyNot} ({hiddenSchemes.length})
            </span>
          </button>

          {showNotForYou && (
            <div className="flex flex-col gap-4">
              {hiddenSchemes.map(renderSchemeCard)}
            </div>
          )}
        </div>
      )}
    </main>
  );
};
