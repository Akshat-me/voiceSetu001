import React, { useEffect, useState } from 'react';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';

export type TaskWorkflowStatus = 'not_started' | 'in_progress' | 'done';

export interface TaskRecord {
  id: string;
  workflowStatus: TaskWorkflowStatus;
  deadlineDate?: string | null;
  reminderOn: boolean;
  linkedDocId?: string;
  en: { title: string; subtitle?: string };
  hi: { title: string; subtitle?: string };
}

interface MyTasksScreenProps {
  lang: Lang;
  tasks: TaskRecord[];
  submittedNotice: string | null;
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onToggleReminder: (taskId: string) => void;
  onCycleStatus: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenDocuments: () => void;
  onDismissNotice: () => void;
}

const STATUS_STYLE: Record<
  TaskWorkflowStatus,
  { chip: string; icon: string; filled: boolean }
> = {
  not_started: {
    chip: 'bg-light-surface-container text-light-on-surface border border-light-outline',
    icon: 'radio_button_unchecked',
    filled: false,
  },
  in_progress: {
    chip: 'bg-status-partial-container text-on-status-partial-container border border-status-partial',
    icon: 'pending',
    filled: false,
  },
  done: {
    chip: 'bg-status-match-container text-on-status-match-container border border-status-match',
    icon: 'check_circle',
    filled: true,
  },
};

export function computeDaysLeft(deadlineDate?: string | null): number | null {
  if (!deadlineDate) return null;
  const parts = deadlineDate.split('-').map((p) => Number(p));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatShortDate(deadlineDate: string, lang: Lang): string {
  const [y, m, d] = deadlineDate.split('-').map((p) => Number(p));
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(dateObj);
}

export const MyTasksScreen: React.FC<MyTasksScreenProps> = ({
  lang,
  tasks,
  submittedNotice,
  activeSpeakerId,
  onSpeak,
  onToggleReminder,
  onCycleStatus,
  onDeleteTask,
  onOpenDocuments,
  onDismissNotice,
}) => {
  const [reminderToast, setReminderToast] = useState<string | null>(null);
  const [pendingDeleteTask, setPendingDeleteTask] = useState<TaskRecord | null>(null);
  const t = translations[lang];

  useEffect(() => {
    if (!reminderToast) return;
    const timer = globalThis.setTimeout(() => setReminderToast(null), 3500);
    return () => globalThis.clearTimeout(timer);
  }, [reminderToast]);

  const sortedTasks = [...tasks]
    .map((task) => ({
      task,
      daysLeft: computeDaysLeft(task.deadlineDate),
    }))
    .sort((a, b) => {
      if (a.daysLeft === null && b.daysLeft === null) return 0;
      if (a.daysLeft === null) return 1;
      if (b.daysLeft === null) return -1;
      return a.daysLeft - b.daysLeft;
    });

  const handleRemindClick = (task: TaskRecord) => {
    onToggleReminder(task.id);
    setReminderToast(t.tasks.reminderToast);
    onSpeak(t.tasks.reminderToast, `remind-${task.id}`);
  };

  const handleRequestDelete = (task: TaskRecord) => {
    const taskTitle = (task[lang] || task.en).title;
    setPendingDeleteTask(task);
    onSpeak(`${t.tasks.deletePopupTitle} ${taskTitle}`, `confirm-del-${task.id}`);
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteTask) return;
    const idToDelete = pendingDeleteTask.id;
    setPendingDeleteTask(null);
    onDeleteTask(idToDelete);
    setReminderToast(t.tasks.deletedToast);
    onSpeak(t.tasks.deletedToast, `deleted-${idToDelete}`);
  };

  return (
    <main className="flex-1 px-4 md:px-8 pt-6 pb-8 max-w-3xl w-full mx-auto flex flex-col gap-5">
      {/* Delete Task Confirmation Popup */}
      {pendingDeleteTask && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-task-title"
          className="fixed inset-0 z-50 bg-light-on-surface/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-light-surface border-2 border-light-error shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    delete_forever
                  </span>
                </div>
                <h2
                  id="delete-task-title"
                  className="font-headline text-[22px] leading-[28px] font-bold text-light-error"
                >
                  {t.tasks.deletePopupTitle}
                </h2>
              </div>
              <SpeakerButton
                text={`${t.tasks.deletePopupTitle}. ${(pendingDeleteTask[lang] || pendingDeleteTask.en).title}. ${t.tasks.deletePopupBody}`}
                ariaLabel={t.tasks.deletePopupTitle}
                speakerId="delete-task-popup-speaker"
                isActive={activeSpeakerId === 'delete-task-popup-speaker'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[56px] min-w-[56px]"
              />
            </div>

            <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-4 py-3">
              <p className="font-title text-[18px] leading-[24px] font-bold text-light-on-surface">
                {(pendingDeleteTask[lang] || pendingDeleteTask.en).title}
              </p>
            </div>

            <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface">
              {t.tasks.deletePopupBody}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteTask(null)}
                className="min-h-[56px] px-4 py-3 rounded-xl border-2 border-light-outline bg-light-surface text-light-on-surface font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low active:scale-[0.98] transition-transform duration-100"
              >
                <span>{t.tasks.cancelDeleteBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[56px] px-4 py-3 rounded-xl bg-light-error text-light-on-error font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-transform duration-100"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  delete
                </span>
                <span>{t.tasks.confirmDeleteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[30px] leading-[36px] font-bold text-light-on-surface">
          {t.tasks.heading}
        </h1>
        <button
          type="button"
          onClick={onOpenDocuments}
          className="min-h-[56px] px-4 rounded-full bg-light-secondary-container text-light-on-secondary-container border-2 border-light-primary font-label text-[18px] font-bold inline-flex items-center gap-1.5 hover:bg-light-secondary-container/80 active:scale-95 transition-transform duration-100 whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            folder_open
          </span>
          <span>{t.tasks.papersButton}</span>
        </button>
      </div>

      {submittedNotice && (
        <div
          role="status"
          className="rounded-2xl bg-status-match-container border-2 border-status-match p-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="material-symbols-outlined material-symbols-filled text-[26px] text-status-match shrink-0"
              aria-hidden="true"
            >
              check_circle
            </span>
            <p className="font-label text-[18px] font-bold text-on-status-match-container">
              {submittedNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label={t.controls.close}
            className="min-h-[48px] min-w-[48px] rounded-full text-on-status-match-container inline-flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {reminderToast && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-light-secondary-container border-2 border-light-primary p-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="material-symbols-outlined material-symbols-filled text-[26px] text-light-primary shrink-0"
              aria-hidden="true"
            >
              notifications_active
            </span>
            <p className="font-label text-[18px] font-bold text-light-on-secondary-container">
              {reminderToast}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReminderToast(null)}
            aria-label={t.controls.close}
            className="min-h-[48px] min-w-[48px] rounded-full text-light-on-secondary-container inline-flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Deadlines List Sorted by Nearest Deadline */}
      <section className="flex flex-col gap-4" aria-label={t.tasks.heading}>
        {sortedTasks.length === 0 ? (
          <div className="rounded-2xl bg-light-surface border-2 border-light-outline-variant p-6 text-center flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[40px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              event_available
            </span>
            <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface-variant">
              {t.tasks.emptyState}
            </p>
          </div>
        ) : (
          sortedTasks.map(({ task, daysLeft }) => {
            const copy = task[lang] || task.en;
            const statusStyle = STATUS_STYLE[task.workflowStatus] || STATUS_STYLE.not_started;
            const statusWord = t.tasks.statuses[task.workflowStatus] || t.tasks.statuses.not_started;

            const isUrgent =
              daysLeft !== null && daysLeft <= 7 && task.workflowStatus !== 'done';

            let daysLeftText = t.tasks.noDeadline;
            let deadlineDisplay = t.tasks.noDeadline;

            if (daysLeft !== null && task.deadlineDate) {
              if (daysLeft < 0) daysLeftText = t.tasks.overdue;
              else if (daysLeft === 0) daysLeftText = t.tasks.dueToday;
              else if (daysLeft === 1) daysLeftText = t.tasks.oneDayLeft;
              else daysLeftText = `${daysLeft} ${t.tasks.daysLeftSuffix}`;

              deadlineDisplay = `${t.tasks.deadlinePrefix} ${formatShortDate(
                task.deadlineDate,
                lang
              )} · ${daysLeftText}`;
            }

            const speakLine = `${copy.title}. ${isUrgent ? `${t.tasks.urgentBadge}. ` : ''}${deadlineDisplay}. ${statusWord}.`;

            return (
              <article
                key={task.id}
                className={`rounded-2xl bg-light-surface border-2 p-4 md:p-5 flex flex-col gap-3.5 ${
                  isUrgent ? 'border-light-error' : 'border-light-outline-variant'
                }`}
              >
                <header className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    {isUrgent && (
                      <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-light-error-container border border-light-error text-light-on-error-container font-label text-[18px] leading-[22px] font-bold">
                        <span
                          className="material-symbols-outlined material-symbols-filled text-[20px]"
                          aria-hidden="true"
                        >
                          warning
                        </span>
                        <span>{t.tasks.urgentBadge}</span>
                      </span>
                    )}

                    <h2 className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
                      {copy.title}
                    </h2>

                    {copy.subtitle && (
                      <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant">
                        {copy.subtitle}
                      </p>
                    )}

                    <p
                      className={`font-body text-[18px] leading-[26px] font-bold tabular-nums ${
                        isUrgent
                          ? 'text-light-error'
                          : daysLeft === null
                          ? 'text-light-on-surface-variant font-medium'
                          : 'text-light-primary'
                      }`}
                    >
                      {deadlineDisplay}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <SpeakerButton
                      text={speakLine}
                      ariaLabel={`Listen ${copy.title}`}
                      speakerId={`task-${task.id}`}
                      isActive={activeSpeakerId === `task-${task.id}`}
                      onSpeak={onSpeak}
                      variant="ghost"
                      className="min-h-[56px] min-w-[56px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRequestDelete(task)}
                      aria-label={`${t.tasks.deleteTaskAria}: ${copy.title}`}
                      className="min-h-[56px] min-w-[56px] rounded-full border-2 border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-error hover:text-light-error hover:bg-light-error-container/30 inline-flex items-center justify-center active:scale-95 transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error"
                    >
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                </header>

                <footer className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-light-outline-variant">
                  {/* Status Chip: Not started / In progress / Done */}
                  <button
                    type="button"
                    onClick={() => onCycleStatus(task.id)}
                    title={t.tasks.tapStatusHint}
                    className={`min-h-[56px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-label text-[18px] font-bold active:scale-[0.98] transition-transform duration-100 whitespace-nowrap ${statusStyle.chip}`}
                  >
                    <span
                      className={`material-symbols-outlined text-[22px] ${
                        statusStyle.filled ? 'material-symbols-filled' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {statusStyle.icon}
                    </span>
                    <span>{statusWord}</span>
                  </button>

                  {/* Bell Icon Labelled "Remind me" */}
                  <button
                    type="button"
                    onClick={() => handleRemindClick(task)}
                    aria-pressed={task.reminderOn}
                    className={`min-h-[56px] px-4 py-2 rounded-2xl border-2 font-label text-[18px] font-bold inline-flex items-center gap-2 active:scale-[0.98] transition-all duration-100 whitespace-nowrap ${
                      task.reminderOn
                        ? 'bg-light-secondary-container text-light-primary border-light-primary'
                        : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[22px] ${
                        task.reminderOn ? 'material-symbols-filled' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {task.reminderOn ? 'notifications_active' : 'notifications'}
                    </span>
                    <span>{t.tasks.remindMe}</span>
                  </button>
                </footer>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
};
