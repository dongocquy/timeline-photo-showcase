import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { EventPhoto, TimelineEvent } from '../types/timeline';
import { formatVietnameseDate } from '../utils/date';
import { MagneticButton } from './MagneticButton';

interface FullscreenLightboxProps {
  photos: EventPhoto[];
  event: TimelineEvent;
  initialIndex: number;
  onClose: () => void;
}

export const FullscreenLightbox: React.FC<FullscreenLightboxProps> = ({
  photos,
  event,
  initialIndex,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  }, [photos.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }, [photos.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handleNext, handlePrev]);

  useEffect(() => {
    if (!isPlaying || photos.length <= 1) return;
    const timer = window.setInterval(handleNext, 3200);
    return () => window.clearInterval(timer);
  }, [isPlaying, photos.length, handleNext]);

  const currentPhoto = photos[currentIndex];
  const accent = event?.themeColor || '#38bdf8';

  if (!currentPhoto) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-8"
    >
      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-4 z-10">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: accent }}
          >
            {formatVietnameseDate(event.date)} • {event.title}
          </span>
          <p className="text-slate-400 text-xs mt-0.5">
            Ảnh {currentIndex + 1} / {photos.length}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <MagneticButton
            onClick={() => setIsPlaying((prev) => !prev)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2 border border-white/15 cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 text-amber-400" /> Dừng trình chiếu
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-emerald-400" /> Tự động chạy
              </>
            )}
          </MagneticButton>

          <MagneticButton
            onClick={onClose}
            ariaLabel="Đóng trình xem ảnh"
            className="p-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/40 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </MagneticButton>
        </div>
      </div>

      {/* Main image stage */}
      <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
        {photos.length > 1 && (
          <MagneticButton
            onClick={handlePrev}
            ariaLabel="Ảnh trước"
            className="absolute left-2 sm:left-6 z-20 p-3.5 rounded-full bg-slate-900/80 hover:bg-white/20 text-white border border-white/20 shadow-2xl cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </MagneticButton>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentPhoto.id}
            initial={{ opacity: 0, scale: 0.88, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.05, y: -15 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className="max-w-5xl max-h-[72vh] flex flex-col items-center"
          >
            <img
              src={currentPhoto.url}
              alt={currentPhoto.caption}
              className="max-h-[64vh] w-auto object-contain rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] border border-white/15"
            />
            <p className="mt-4 text-center text-white text-sm sm:text-base font-medium max-w-2xl px-4">
              {currentPhoto.caption}
            </p>
          </motion.div>
        </AnimatePresence>

        {photos.length > 1 && (
          <MagneticButton
            onClick={handleNext}
            ariaLabel="Ảnh tiếp theo"
            className="absolute right-2 sm:right-6 z-20 p-3.5 rounded-full bg-slate-900/80 hover:bg-white/20 text-white border border-white/20 shadow-2xl cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </MagneticButton>
        )}
      </div>

      {/* Bottom thumbnail strip */}
      <div className="flex items-center justify-center gap-2.5 overflow-x-auto py-2">
        {photos.map((p, idx) => (
          <motion.button
            key={p.id}
            type="button"
            whileHover={{ scale: 1.15, y: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setCurrentIndex(idx)}
            className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
              idx === currentIndex
                ? 'scale-110 shadow-lg'
                : 'opacity-45 hover:opacity-90 border-transparent'
            }`}
            style={{
              borderColor: idx === currentIndex ? accent : 'transparent',
            }}
          >
            <img src={p.url} alt="" className="w-full h-full object-cover" />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
};
