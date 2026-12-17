import React, { useState } from 'react';
import { motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import type { EventPhoto, TimelineEvent } from '../types/timeline';

interface CoverflowStage3DProps {
  event: TimelineEvent;
  photos: EventPhoto[];
  activeIndex: number;
  onSelectIndex: (index: number, dir?: number) => void;
  onOpenLightbox: (index: number) => void;
}

export const CoverflowStage3D: React.FC<CoverflowStage3DProps> = ({
  event,
  photos,
  activeIndex,
  onSelectIndex,
  onOpenLightbox,
}) => {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const safeIndex = photos.length > 0 ? activeIndex % photos.length : 0;
  const accent = event.themeColor || '#f59e0b';

  const handlePrev = () => {
    if (photos.length <= 1) return;
    onSelectIndex((safeIndex - 1 + photos.length) % photos.length, -1);
  };

  const handleNext = () => {
    if (photos.length <= 1) return;
    onSelectIndex((safeIndex + 1) % photos.length, 1);
  };

  const handleDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (photos.length <= 1) return;
    if (info.offset.x < -45 || info.velocity.x < -280) {
      handleNext();
    } else if (info.offset.x > 45 || info.velocity.x > 280) {
      handlePrev();
    }
  };

  const getRelativeOffset = (idx: number): number => {
    const n = photos.length;
    if (n <= 1) return 0;
    let diff = idx - safeIndex;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    return diff;
  };

  return (
    <motion.div
      drag={photos.length > 1 ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.14}
      onDragEnd={handleDragEnd}
      className="relative w-full h-[100dvh] flex flex-col items-center justify-center pt-16 pb-24 select-none group cursor-grab active:cursor-grabbing overflow-hidden"
    >
      {/* Fluid 3D Perspective Stage */}
      <div
        style={{ perspective: 1800 }}
        className="relative w-full flex-1 max-h-[68vh] flex items-center justify-center"
      >
        {photos.map((photo, idx) => {
          const offset = getRelativeOffset(idx);
          const absOffset = Math.abs(offset);
          if (absOffset > 2) return null;

          const isCenter = offset === 0;
          const xPercent = offset * 54;
          const rotateY = offset * -24;
          const scale = isCenter ? 1 : absOffset === 1 ? 0.8 : 0.64;
          const zIndex = 30 - absOffset * 10;
          const opacity = isCenter ? 1 : absOffset === 1 ? 0.58 : 0.2;

          return (
            <motion.div
              key={photo.id}
              initial={false}
              animate={{
                x: `${xPercent}%`,
                scale,
                rotateY,
                opacity,
                filter: isCenter ? 'brightness(1)' : 'brightness(0.62)',
              }}
              transition={{
                type: 'spring',
                stiffness: 200,
                damping: 26,
                mass: 0.85,
              }}
              style={{
                zIndex,
                transformStyle: 'preserve-3d',
                boxShadow: isCenter
                  ? '0 40px 100px -18px rgba(0,0,0,0.92)'
                  : '0 24px 60px -14px rgba(0,0,0,0.8)',
              }}
              onClick={() => {
                if (isCenter) {
                  onOpenLightbox(idx);
                } else {
                  onSelectIndex(idx, offset > 0 ? 1 : -1);
                }
              }}
              className="absolute w-[86vw] sm:w-[70vw] lg:w-[58vw] max-w-[980px] h-full rounded-[28px] overflow-hidden bg-zinc-950 ring-1 ring-white/12 cursor-pointer will-change-transform"
            >
              {failedUrls[photo.url] ? (
                <div
                  className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${accent}28, #08080a 75%)`,
                  }}
                >
                  <Film className="w-10 h-10 text-zinc-600 mb-3" />
                  <p className="font-cinema-display text-xl text-zinc-200">
                    {photo.caption || event.title}
                  </p>
                </div>
              ) : (
                <img
                  src={photo.url}
                  alt={photo.caption || event.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() =>
                    setFailedUrls((prev) => ({ ...prev, [photo.url]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

              {isCenter && (
                <div className="absolute bottom-4 inset-x-5 sm:inset-x-7">
                  <p className="text-xs sm:text-[13px] font-medium text-white/90 leading-snug line-clamp-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                    {photo.caption || event.title}
                  </p>
                </div>
              )}
            </motion.div>
          );
        })}

        {/* Quiet hover arrows */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="hidden sm:flex items-center justify-center absolute left-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white hover:scale-105 active:scale-95 opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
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
              className="hidden sm:flex items-center justify-center absolute right-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full ios-glass text-white/90 hover:text-white hover:scale-105 active:scale-95 opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Minimal dot indicators */}
      {photos.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-6">
          {photos.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Ảnh ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectIndex(idx, idx >= safeIndex ? 1 : -1);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === safeIndex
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
