import React, { useState } from 'react';
import { CATEGORIES, translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';

interface HomeScreenProps {
  lang: Lang;
  activeSpeakerId: string | null;
  onSpeak: (text: string, id?: string) => void;
  onSelectCategory: (categoryId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  lang,
  activeSpeakerId,
  onSpeak,
  onSelectCategory,
}) => {
  const [missingImages, setMissingImages] = useState<Record<string, boolean>>({});
  const t = translations[lang];

  return (
    <main className="flex-1 px-4 md:px-8 pt-5 md:pt-8 pb-6 flex flex-col gap-5 md:gap-7">
      {/* Big Greeting + Speaker Button */}
      <section className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[28px] leading-[34px] sm:text-[32px] sm:leading-[38px] md:text-[36px] md:leading-[44px] tracking-tight font-bold text-light-on-surface text-balance">
          {t.home.greeting}
        </h1>
        <SpeakerButton
          text={t.home.greeting}
          ariaLabel={t.home.greetingAria}
          speakerId="home-greeting"
          isActive={activeSpeakerId === 'home-greeting'}
          onSpeak={onSpeak}
        />
      </section>

      {/* Responsive 2x3 Grid of Big Picture Tiles (full words always visible, never truncated) */}
      <section aria-label="Service categories">
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-5 items-stretch">
          {CATEGORIES.map((cat) => {
            const copy = t.home.categories[cat.id as keyof typeof t.home.categories];
            const isMissing = Boolean(missingImages[cat.id]);

            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectCategory(cat.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCategory(cat.id);
                  }
                }}
                className="h-full rounded-2xl bg-light-surface border-2 border-light-outline-variant hover:border-light-primary overflow-hidden flex flex-col cursor-pointer active:scale-[0.98] transition-all duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/30"
              >
                <div className="relative w-full aspect-[4/3] bg-light-surface-container-high overflow-hidden border-b border-light-outline-variant">
                  {isMissing ? (
                    <div
                      aria-label={copy.alt}
                      className="w-full h-full bg-gradient-to-br from-light-secondary-container to-light-surface-container flex items-center justify-center text-light-primary"
                    >
                      <span className="material-symbols-outlined text-[46px]" aria-hidden="true">
                        {cat.fallbackIcon}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={cat.image}
                      alt={copy.alt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setMissingImages((prev) => ({
                          ...prev,
                          [cat.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}

                  <SpeakerButton
                    text={copy.speak}
                    ariaLabel={`Listen ${copy.title}`}
                    speakerId={`tile-${cat.id}`}
                    isActive={activeSpeakerId === `tile-${cat.id}`}
                    onSpeak={onSpeak}
                    variant="ghost"
                    className="absolute top-2 right-2 bg-light-surface/95 border-2 border-light-outline-variant shadow-sm min-h-[56px] min-w-[56px]"
                  />
                </div>

                {/* Full-width label container with word wrapping so complete words always show on any screen size */}
                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-center gap-0.5 min-w-0">
                  <span className="font-title text-[18px] sm:text-[20px] leading-[24px] sm:leading-[26px] font-bold text-light-on-surface break-words whitespace-normal">
                    {copy.title}
                  </span>
                  <span className="font-body text-[18px] leading-[24px] font-medium text-light-on-surface-variant break-words whitespace-normal">
                    {copy.secondary}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Voice Prompt Line */}
      <section className="pt-1 flex flex-col items-center">
        <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface text-center">
          {t.controls.micPrompt}
        </p>
      </section>
    </main>
  );
};
