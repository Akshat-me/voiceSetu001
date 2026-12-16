import React from 'react';
import { translations } from '../i18n';

export type Lang = 'en' | 'hi';
export type ScreenId =
  | 'home'
  | 'question'
  | 'results'
  | 'detail'
  | 'fill-form'
  | 'doc-verify'
  | 'doc-upload'
  | 'final-review'
  | 'documents'
  | 'tasks'
  | 'help';

export type TabId = 'ask' | 'tasks' | 'help';

interface AppShellProps {
  screen: ScreenId;
  lang: Lang;
  headerTitle?: string;
  isListening: boolean;
  micPaused: boolean;
  recognizedText: string | null;
  interimText: string | null;
  voiceNotice: string | null;
  speakingCaption: string | null;
  onSetLang: (lang: Lang) => void;
  onSelectTab: (tab: TabId) => void;
  onBack?: () => void;
  onToggleMic: () => void;
  onRepeat: () => void;
  onDismissRecognized: () => void;
  onStopSpeaking: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  screen,
  lang,
  headerTitle,
  isListening,
  micPaused,
  recognizedText,
  interimText,
  voiceNotice,
  speakingCaption,
  onSetLang,
  onSelectTab,
  onBack,
  onToggleMic,
  onRepeat,
  onDismissRecognized,
  onStopSpeaking,
  children,
}) => {
  const t = translations[lang];
  const isMainTab = screen === 'home' || screen === 'tasks' || screen === 'help';
  const activeTab: TabId =
    screen === 'tasks' || screen === 'documents'
      ? 'tasks'
      : screen === 'help'
      ? 'help'
      : 'ask';

  return (
    <div className="min-h-screen bg-light-background text-light-on-background flex flex-col">
      {/* Top App Bar */}
      <header className="sticky top-0 z-20 bg-light-surface border-b-2 border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-2.5 flex items-center justify-between gap-3 md:gap-8">
          {isMainTab ? (
            <button
              type="button"
              onClick={() => onSelectTab('ask')}
              className="flex items-center gap-2.5 shrink-0 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="w-11 h-11 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  record_voice_over
                </span>
              </span>
              <span className="font-headline text-[22px] leading-[28px] font-bold text-light-primary whitespace-nowrap shrink-0">
                {t.appName}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label={t.backAria}
                className="min-h-[56px] min-w-[56px] rounded-full bg-light-surface-container-low border-2 border-light-outline-variant text-light-primary inline-flex items-center justify-center hover:border-light-primary active:scale-95 transition-transform duration-100 shrink-0"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  arrow_back
                </span>
              </button>
              <span className="font-title text-[20px] leading-[26px] font-bold text-light-primary tabular-nums truncate">
                {headerTitle || t.appName}
              </span>
            </div>
          )}

          {/* Desktop 3-Tab Navigation */}
          <nav aria-label="Primary desktop navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => onSelectTab('ask')}
              className={`min-h-[48px] px-3 font-label text-[18px] font-bold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                activeTab === 'ask'
                  ? 'text-light-primary underline decoration-2 underline-offset-8'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              {t.nav.ask}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('tasks')}
              className={`min-h-[48px] px-3 font-label text-[18px] font-bold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                activeTab === 'tasks'
                  ? 'text-light-primary underline decoration-2 underline-offset-8'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              {t.nav.tasks}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('help')}
              className={`min-h-[48px] px-3 font-label text-[18px] font-bold whitespace-nowrap shrink-0 transition-colors duration-100 ${
                activeTab === 'help'
                  ? 'text-light-primary underline decoration-2 underline-offset-8'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              {t.nav.help}
            </button>
          </nav>

          {/* Language Toggle always in top-right corner */}
          <div
            className="inline-flex items-center rounded-full border-2 border-light-primary bg-light-surface-container-low p-1 shrink-0"
            role="group"
            aria-label={t.langToggleAria}
          >
            <button
              type="button"
              onClick={() => onSetLang('hi')}
              aria-pressed={lang === 'hi'}
              className={`min-h-[56px] min-w-[56px] px-3.5 rounded-full font-label text-[18px] font-bold whitespace-nowrap shrink-0 transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                lang === 'hi'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-primary hover:bg-light-secondary-container/50'
              }`}
            >
              हिं
            </button>
            <button
              type="button"
              onClick={() => onSetLang('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-[56px] min-w-[56px] px-3.5 rounded-full font-label text-[18px] font-bold whitespace-nowrap shrink-0 transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                lang === 'en'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-primary hover:bg-light-secondary-container/50'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 w-full max-w-5xl mx-auto flex flex-col pb-[230px] md:pb-[150px]">
        {children}
      </div>

      {/* Recognised Speech Bubble (live interim or matched final speech) */}
      {(interimText || recognizedText) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[196px] md:bottom-[124px] left-4 right-4 z-40 max-w-md mx-auto rounded-2xl bg-light-secondary-container border-2 border-light-primary text-light-on-secondary-container px-4 py-3 shadow-lg flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="material-symbols-outlined text-[24px] text-light-primary shrink-0"
              aria-hidden="true"
            >
              chat_bubble
            </span>
            <p className="font-body text-[18px] leading-snug font-semibold">
              {t.controls.recognizedPrefix} “{interimText || recognizedText}”
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissRecognized}
            aria-label={t.controls.close}
            className="min-h-[48px] min-w-[48px] rounded-full hover:bg-light-primary/10 inline-flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Live Speech Playback Caption (from speechSynthesis) */}
      {speakingCaption && !recognizedText && !interimText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[196px] md:bottom-[124px] left-4 right-4 z-40 max-w-md mx-auto rounded-2xl bg-light-inverse-surface text-light-inverse-on-surface px-4 py-3 shadow-lg flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="material-symbols-outlined text-[24px] text-light-inverse-primary shrink-0"
              aria-hidden="true"
            >
              graphic_eq
            </span>
            <p className="font-body text-[18px] leading-snug line-clamp-2">{speakingCaption}</p>
          </div>
          <button
            type="button"
            onClick={onStopSpeaking}
            aria-label={t.controls.stopAudioAria}
            className="min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Fixed Bottom Dock: Mic + Start (Home) / Repeat (Other pages) + 3-Tab Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-light-surface/95 backdrop-blur-sm border-t-2 border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-4 py-2 flex flex-col items-center gap-1.5">
          {/* While always-on listening: "Listening… / सुन रहा हूँ…" indicator */}
          {isListening && (
            <div
              role="status"
              aria-live="polite"
              className="px-4 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                graphic_eq
              </span>
              <span>{t.controls.listeningBadge}</span>
            </div>
          )}

          {/* Fallback or paused status message */}
          {!isListening && (voiceNotice || micPaused) && (
            <p
              role="status"
              className="font-body text-[18px] leading-snug font-semibold text-status-paper text-center"
            >
              {voiceNotice || t.controls.micPausedNotice}
            </p>
          )}

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={onToggleMic}
              aria-pressed={isListening}
              aria-label={t.controls.micAria}
              className={`w-[72px] h-[72px] rounded-full flex items-center justify-center transition-transform duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/40 shrink-0 ${
                isListening
                  ? 'bg-status-match text-white border-4 border-status-match-container animate-pulse ring-4 ring-status-match/40 scale-105'
                  : 'bg-light-primary text-light-on-primary border-4 border-light-secondary-container hover:bg-light-primary-container active:scale-95'
              }`}
            >
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                {isListening ? 'graphic_eq' : micPaused ? 'mic_off' : 'mic'}
              </span>
            </button>

            {screen === 'home' ? (
              <button
                type="button"
                onClick={onRepeat}
                aria-label={t.controls.startAria}
                className="min-h-[56px] px-6 py-3 rounded-xl bg-light-primary text-light-on-primary border-2 border-light-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:bg-light-primary-container active:scale-95 transition-transform duration-100 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  play_arrow
                </span>
                <span>{t.controls.start}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRepeat}
                aria-label={t.controls.repeatAria}
                className="min-h-[56px] px-5 py-3 rounded-xl bg-light-surface-container-low text-light-primary border-2 border-light-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:bg-light-secondary-container/40 active:scale-95 transition-transform duration-100 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  replay
                </span>
                <span>{t.controls.repeat}</span>
              </button>
            )}
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="md:hidden border-t-2 border-light-outline-variant grid grid-cols-3 bg-light-surface"
        >
          <button
            type="button"
            onClick={() => onSelectTab('ask')}
            className={`min-h-[56px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-100 ${
              activeTab === 'ask'
                ? 'bg-light-secondary-container text-light-primary border-t-4 border-light-primary'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'ask' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              mic
            </span>
            <span className="font-label text-[14px] font-bold whitespace-nowrap">
              {t.nav.ask}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('tasks')}
            className={`min-h-[56px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-100 ${
              activeTab === 'tasks'
                ? 'bg-light-secondary-container text-light-primary border-t-4 border-light-primary'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'tasks' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              event_note
            </span>
            <span className="font-label text-[14px] font-bold whitespace-nowrap">
              {t.nav.tasks}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('help')}
            className={`min-h-[56px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-100 ${
              activeTab === 'help'
                ? 'bg-light-secondary-container text-light-primary border-t-4 border-light-primary'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'help' ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              support_agent
            </span>
            <span className="font-label text-[14px] font-bold whitespace-nowrap">
              {t.nav.help}
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
};
