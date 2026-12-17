import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, Pause, Play } from 'lucide-react';
import type { EventPhoto, TimelineEvent } from '../types/timeline';
import {
  getKenBurnsClass,
  getSilkyCinemaTransition,
} from '../utils/cinematicEffects';
import { formatVietnameseDate } from '../utils/date';

interface CinemaReelStageProps {
  event: TimelineEvent;
  photos: EventPhoto[];
  activeIndex: number;
  direction: number;
  onSelectIndex: (index: number, dir?: number) => void;
  onOpenLightbox: (index: number) => void;
}

const AUTOPLAY_DURATION_MS = 6000;

export const CinemaReelStage: React.FC<CinemaReelStageProps> = ({
  event,
  photos,
  activeIndex,
  direction,
  onSelectIndex,
  onOpenLightbox,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [stepCount, setStepCount] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeIndex = photos.length > 0 ? activeIndex % photos.length : 0;
  const currentPhoto = photos[safeIndex];
  const accent = event.themeColor || '#f59e0b';

  const handleNext = useCallback(() => {
    if (photos.length <= 1) return;
    setStepCount((c) => c + 1);
    onSelectIndex((safeIndex + 1) % photos.length, 1);
  }, [photos.length, safeIndex, onSelectIndex]);

  const handlePrev = useCallback(() => {
    if (photos.length <= 1) return;
    setStepCount((c) => c + 1);
    onSelectIndex((safeIndex - 1 + photos.length) % photos.length, -1);
  }, [photos.length, safeIndex, onSelectIndex]);

  useEffect(() => {
    if (!isPlaying || photos.length <= 1) return;
    const timer = window.setTimeout(handleNext, AUTOPLAY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, photos.length, safeIndex, handleNext]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (photos.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -300) {
      handleNext();
    } else if (info.offset.x > 55 || info.velocity.x > 300) {
      handlePrev();
    }
  };

  if (!currentPhoto) return null;

  const { variants, transition } = getSilkyCinemaTransition(
    stepCount + safeIndex,
    direction
  );
  const kenBurnsClass = getKenBurnsClass(safeIndex);

  return (
    <motion.section
      drag={photos.length > 1 ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.14}
      onDragEnd={handleDragEnd}
      className="relative w-full h-[100dvh] overflow-hidden bg-black select-none group cursor-grab active:cursor-grabbing"
    >
      {/* Full-Bleed Edge-to-Edge Cinema Canvas (Apple Photos Memories style) */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={`${event.id}-${currentPhoto.id}`}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transition}
          onClick={() => onOpenLightbox(safeIndex)}
          className="absolute inset-0 w-full h-full will-change-transform cursor-pointer"
        >
          {failedUrls[currentPhoto.url] ? (
            <div
              className="w-full h-full flex flex-col items-center justify-center px-8 text-center"
              style={{
                background: `radial-gradient(circle at 35% 30%, ${accent}33, #050507 72%)`,
              }}
            >
              <Film className="w-12 h-12 text-zinc-600 mb-3" />
              <p className="font-cinema-display text-2xl text-zinc-200 max-w-xl">
                {currentPhoto.caption || event.title}
              </p>
            </div>
          ) : (
            <img
              src={currentPhoto.url}
              alt={currentPhoto.caption || event.title}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [currentPhoto.url]: true }))
              }
              style={{ filter: 'contrast(1.04) saturate(1.06)' }}
              className={`w-full h-full object-cover ${kenBurnsClass}`}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Whisper-soft cinema atmosphere layers */}
      <div className="pointer-events-none absolute inset-0 cinema-vignette" />
      <div className="pointer-events-none absolute inset-0 cinema-film-grain opacity-[0.045] mix-blend-overlay" />

      {/* Top & bottom gentle gradients so controls and small caption stay readable without covering the photo */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 via-black/20 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-36 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

      {/* Whisper-quiet hover chevrons (invisible until cursor approaches) */}
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Ảnh trước"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="hidden sm:flex items-center justify-center absolute left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white hover:scale-105 active:scale-95 opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="Ảnh tiếp theo"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="hidden sm:flex items-center justify-center absolute right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white hover:scale-105 active:scale-95 opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Compact single-line small caption + iOS Progress Dots above the Bottom Pill */}
      <div className="pointer-events-none absolute inset-x-0 bottom-20 sm:bottom-[86px] z-20 px-6 sm:px-12 lg:px-16">
        <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
          <AnimatePresence mode="wait">
            {(() => {
              const trimmedCaption = (currentPhoto.caption || '').trim();
              const trimmedTitle = event.title.trim();
              const displayLabel =
                trimmedCaption &&
                trimmedCaption.toLowerCase() !== trimmedTitle.toLowerCase()
                  ? trimmedCaption
                  : trimmedTitle;

              return (
                <motion.p
                  key={`story-${event.id}-${currentPhoto.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="text-xs sm:text-[13px] font-medium tracking-wide text-white/85 max-w-2xl mx-auto line-clamp-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                >
                  <span>{formatVietnameseDate(event.date)}</span>
                  {displayLabel && (
                    <>
                      <span className="mx-2 text-white/40">·</span>
                      <span>{displayLabel}</span>
                    </>
                  )}
                </motion.p>
              );
            })()}
          </AnimatePresence>

          {/* Apple-style minimalist progress pills + tiny quiet Play/Pause glyph */}
          {photos.length > 1 && (
            <div className="pointer-events-auto mt-2.5 flex items-center gap-3">
              <button
                type="button"
                aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPlaying((prev) => !prev);
                }}
                className="w-7 h-7 rounded-full ios-glass flex items-center justify-center text-white/85 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3 h-3 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex items-center gap-1.5">
                {photos.map((photo, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      aria-label={`Ảnh ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setStepCount((c) => c + 1);
                        onSelectIndex(idx, idx >= safeIndex ? 1 : -1);
                      }}
                      className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-400 cursor-pointer ${
                        isActive
                          ? 'w-9 bg-white/30'
                          : 'w-1.5 bg-white/35 hover:bg-white/65'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          key={`dot-${event.id}-${safeIndex}-${isPlaying}`}
                          initial={{ scaleX: isPlaying ? 0 : 1 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: isPlaying ? AUTOPLAY_DURATION_MS / 1000 : 0.25,
                            ease: 'linear',
                          }}
                          style={{ transformOrigin: 'left' }}
                          className="absolute inset-0 bg-white rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
};
