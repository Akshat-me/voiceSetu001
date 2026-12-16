import React from 'react';
import questionsData from '../data/questions.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';

export interface QuestionOption {
  id: string;
  icon: string;
  tone: 'match' | 'primary' | 'neutral' | string;
  label: { en: string; hi: string };
  keywords: string[];
}

export interface QuestionItem {
  id: string;
  prompt: { en: string; hi: string };
  options: QuestionOption[];
}

type QuestionsByCategory = Record<string, QuestionItem[]>;
const QUESTIONS_MAP = questionsData as QuestionsByCategory;

interface QuestionScreenProps {
  lang: Lang;
  categoryId: string;
  stepIndex: number;
  selectedAnswerId?: string;
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onSelectAnswer: (questionId: string, optionId: string) => void;
}

export const QuestionScreen: React.FC<QuestionScreenProps> = ({
  lang,
  categoryId,
  stepIndex,
  selectedAnswerId,
  activeSpeakerId,
  onSpeak,
  onSelectAnswer,
}) => {
  const t = translations[lang];
  const questions = QUESTIONS_MAP[categoryId] || QUESTIONS_MAP.farming || [];
  const currentQ = questions[stepIndex] || questions[0];
  const total = questions.length || 1;
  const progressPercent = Math.round(((stepIndex + 1) / total) * 100);
  const progressLabel = `${t.question.counterPrefix} ${stepIndex + 1} ${t.question.counterOf} ${total}`;

  if (!currentQ) {
    return null;
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Progress Label & Bar */}
      <div className="px-4 md:px-8 pt-4 max-w-2xl w-full mx-auto flex flex-col gap-2">
        <p className="font-label text-[18px] leading-[24px] font-bold text-light-primary tabular-nums">
          {progressLabel}
        </p>
        <div
          className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden"
          role="progressbar"
          aria-valuenow={stepIndex + 1}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-label={progressLabel}
        >
          <div
            className="h-full bg-light-primary rounded-full transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Single Question */}
      <main className="flex-1 px-4 md:px-8 pt-5 pb-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-headline text-[26px] leading-[34px] font-bold text-light-on-surface text-balance">
            {currentQ.prompt[lang]}
          </h1>
          <SpeakerButton
            text={currentQ.prompt[lang]}
            ariaLabel={t.question.listenQuestionAria}
            speakerId={`q-${currentQ.id}`}
            isActive={activeSpeakerId === `q-${currentQ.id}`}
            onSpeak={onSpeak}
          />
        </div>

        {/* 2-4 Large Answer Cards */}
        <div className="flex flex-col gap-3.5">
          {currentQ.options.map((opt) => {
            const isSelected = selectedAnswerId === opt.id;
            const badgeClasses =
              opt.tone === 'match'
                ? 'bg-status-match-container text-status-match'
                : opt.tone === 'primary'
                ? 'bg-light-secondary-container text-light-primary'
                : 'bg-light-surface-container text-light-on-surface-variant';

            return (
              <div
                key={opt.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectAnswer(currentQ.id, opt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAnswer(currentQ.id, opt.id);
                  }
                }}
                className={`min-h-[64px] w-full rounded-2xl bg-light-surface border-2 p-4 md:p-5 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.98] transition-all duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/30 ${
                  isSelected
                    ? 'border-light-primary bg-light-secondary-container/25'
                    : 'border-light-outline-variant hover:border-light-primary'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${badgeClasses}`}
                  >
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      {opt.icon}
                    </span>
                  </div>
                  <span className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                    {opt.label[lang]}
                  </span>
                </div>
                <SpeakerButton
                  text={opt.label[lang]}
                  ariaLabel={`Listen ${opt.label[lang]}`}
                  speakerId={`q-opt-${opt.id}`}
                  isActive={activeSpeakerId === `q-opt-${opt.id}`}
                  onSpeak={onSpeak}
                  variant="ghost"
                  className="min-h-[56px] min-w-[56px]"
                />
              </div>
            );
          })}
        </div>

        {/* Optional Skip / Not sure button so users can leave 1-2 answers missing */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSelectAnswer(currentQ.id, 'skipped')}
            className={`min-h-[56px] w-full rounded-2xl border-2 px-5 py-3 font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 transition-colors duration-100 active:scale-[0.98] ${
              selectedAnswerId === 'skipped'
                ? 'border-light-primary bg-light-secondary-container/30 text-light-primary'
                : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              help_outline
            </span>
            <span>{t.question.skipCard}</span>
          </button>
        </div>
      </main>
    </div>
  );
};
