import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { EventPhoto, TimelineEvent } from '../types/timeline';
import {
  getKenBurnsClass,
  getSilkyCinemaTransition,
} from '../utils/cinematicEffects';
import { formatVietnameseDate } from '../utils/date';

interface FullscreenLightboxProps {
  photos: EventPhoto[];
  event: TimelineEvent;
  initialIndex: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 4500;

export const FullscreenLightbox: React.FC<FullscreenLightboxProps> = ({
  photos,
  event,
  initialIndex,
  isFullscreen,
  onToggleFullscreen,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(1);
  const [stepCount, setStepCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleNext = useCallback(() => {
    setDirection(1);
    setStepCount((c) => c + 1);
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  }, [photos.length]);

  const handlePrev = useCallback(() => {
    setDirection(-1);
    setStepCount((c) => c + 1);
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }, [photos.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handleNext, handlePrev]);

  useEffect(() => {
    if (!isPlaying || photos.length <= 1) return;
    const timer = window.setInterval(handleNext, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, photos.length, handleNext]);

  const handleDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (photos.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -300) {
      handleNext();
    } else if (info.offset.x > 55 || info.velocity.x > 300) {
      handlePrev();
    } else if (info.offset.y > 100) {
      onClose();
    }
  };

  const currentPhoto = photos[currentIndex];
  if (!currentPhoto) return null;

  const { variants, transition } = getSilkyCinemaTransition(
    stepCount + currentIndex,
    direction
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 bg-black/96 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-7 select-none group"
    >
      {/* Top whisper bar: quiet date + single floating glass close button */}
      <div className="relative z-20 flex items-center justify-between">
        <p className="text-xs text-white/60 font-medium">
          <span className="font-cinema-mono text-white/90">
            {String(currentIndex + 1).padStart(2, '0')} /{' '}
            {String(photos.length).padStart(2, '0')}
          </span>
          <span className="mx-2 text-white/30">·</span>
          <span>{formatVietnameseDate(event.date)}</span>
        </p>

        <div className="flex items-center gap-2">
          {photos.length > 1 && (
            <button
              type="button"
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát tự động'}
              onClick={() => setIsPlaying((prev) => !prev)}
              className="w-10 h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          )}

          <button
            type="button"
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            onClick={onToggleFullscreen}
            className="w-10 h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-10 h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main swipeable photo viewport */}
      <motion.div
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.14}
        onDragEnd={handleDragEnd}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
      >
        {photos.length > 1 && (
          <button
            type="button"
            aria-label="Ảnh trước"
            onClick={handlePrev}
            className="hidden sm:flex items-center justify-center absolute left-4 z-20 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentPhoto.id}
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={transition}
            className="relative max-w-[94vw] max-h-[78vh] flex flex-col items-center"
          >
            <div className="relative rounded-[22px] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.9)]">
              <img
                src={currentPhoto.url}
                alt={currentPhoto.caption}
                referrerPolicy="no-referrer"
                draggable={false}
                className={`max-h-[70vh] max-w-[90vw] w-auto object-contain ${
                  isPlaying ? getKenBurnsClass(currentIndex) : ''
                }`}
              />
            </div>

            <p className="mt-3 text-center text-xs sm:text-sm font-medium text-white/85 max-w-2xl px-4">
              {currentPhoto.caption || event.title}
            </p>
          </motion.div>
        </AnimatePresence>

        {photos.length > 1 && (
          <button
            type="button"
            aria-label="Ảnh tiếp theo"
            onClick={handleNext}
            className="hidden sm:flex items-center justify-center absolute right-4 z-20 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </motion.div>

      {/* Subtle iOS dot indicators */}
      {photos.length > 1 && (
        <div className="relative z-20 flex items-center justify-center gap-1.5 py-1">
          {photos.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Ảnh ${idx + 1}`}
              onClick={() => {
                setDirection(idx >= currentIndex ? 1 : -1);
                setStepCount((c) => c + 1);
                setCurrentIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentIndex
                  ? 'w-7 bg-white'
                  : 'w-1.5 bg-white/30 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
};
