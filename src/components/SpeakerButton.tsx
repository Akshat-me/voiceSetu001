import React from 'react';

interface SpeakerButtonProps {
  text: string;
  ariaLabel: string;
  isActive?: boolean;
  onSpeak: (text: string, id?: string) => void;
  speakerId?: string;
  variant?: 'filled' | 'ghost' | 'dark';
  className?: string;
}

export const SpeakerButton: React.FC<SpeakerButtonProps> = ({
  text,
  ariaLabel,
  isActive = false,
  onSpeak,
  speakerId,
  variant = 'filled',
  className = '',
}) => {
  const baseClasses =
    variant === 'filled'
      ? 'min-h-[56px] min-w-[56px] shrink-0 rounded-full bg-light-secondary-container text-light-on-secondary-container border-2 border-light-primary inline-flex items-center justify-center active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/40'
      : variant === 'dark'
      ? 'min-h-[56px] min-w-[56px] shrink-0 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-secondary-container'
      : 'min-h-[48px] min-w-[48px] shrink-0 rounded-full inline-flex items-center justify-center text-light-primary hover:bg-light-secondary-container/50 active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onSpeak(text, speakerId);
      }}
      className={`${baseClasses} ${isActive ? 'ring-4 ring-light-primary bg-light-primary text-light-on-primary' : ''} ${className}`}
    >
      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
        volume_up
      </span>
    </button>
  );
};
