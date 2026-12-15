import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Eye, MapPin, Maximize2 } from 'lucide-react';
import { FALLBACK_PHOTO_URL } from '../data/initialEvents';
import type { EventPhoto, TimelineEvent, ViewMode } from '../types/timeline';
import { formatVietnameseDate } from '../utils/date';

interface PhotoCard3DProps {
  photo: EventPhoto;
  event: TimelineEvent;
  index: number;
  isHovered: boolean;
  anyHovered: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onClick: () => void;
  viewMode: ViewMode;
  isCenterInCarousel?: boolean;
}

export const PhotoCard3D: React.FC<PhotoCard3DProps> = ({
  photo,
  event,
  index,
  isHovered,
  anyHovered,
  onHoverStart,
  onHoverEnd,
  onClick,
  viewMode,
  isCenterInCarousel = false,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 260,
    damping: 22,
  });

  const [glarePos, setGlarePos] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(normX);
    mouseY.set(normY);
    setGlarePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    onHoverEnd();
  };

  const isDimmed = anyHovered && !isHovered;
  const accent = event.themeColor || '#38bdf8';

  return (
    <motion.div
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 35, scale: 0.92 }}
      animate={{
        opacity: isDimmed ? 0.42 : 1,
        y: isHovered ? -14 : 0,
        scale: isHovered
          ? viewMode === 'carousel'
            ? 1.13
            : 1.09
          : isDimmed
            ? 0.94
            : 1,
        filter: isDimmed ? 'blur(1.5px) brightness(0.75)' : 'blur(0px) brightness(1)',
      }}
      exit={{ opacity: 0, scale: 0.85, y: 20 }}
      transition={{
        type: 'spring',
        stiffness: 290,
        damping: 24,
        mass: 0.85,
      }}
      style={{
        rotateX: isHovered ? rotateX : 0,
        rotateY: isHovered ? rotateY : 0,
        transformPerspective: 1100,
        transformStyle: 'preserve-3d',
        zIndex: isHovered ? 40 : isCenterInCarousel ? 20 : 10,
        boxShadow: isHovered
          ? `0 28px 65px -12px rgba(0,0,0,0.85), 0 0 38px -4px ${accent}99, inset 0 0 0 2px ${accent}`
          : '0 14px 32px -10px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(255,255,255,0.1)',
      }}
      onMouseEnter={onHoverStart}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className="group relative cursor-pointer rounded-2xl overflow-hidden bg-slate-900/90 select-none will-change-transform"
    >
      <div
        className={`relative w-full overflow-hidden ${
          viewMode === 'carousel'
            ? 'h-[310px] sm:h-[370px] md:h-[420px]'
            : 'aspect-[4/3]'
        }`}
      >
        <motion.img
          src={photo.url}
          alt={photo.caption || event.title}
          loading="lazy"
          animate={{ scale: isHovered ? 1.08 : 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full h-full object-cover"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_PHOTO_URL) {
              e.currentTarget.src = FALLBACK_PHOTO_URL;
            }
          }}
        />

        {/* Dynamic radial glare following pointer */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.45 : 0,
            background: `radial-gradient(circle 240px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.45), transparent 80%)`,
          }}
        />

        {/* Dark bottom gradient for caption legibility */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent transition-opacity duration-300 ${
            isHovered ? 'opacity-95' : 'opacity-75'
          }`}
        />

        {/* Top badges: index, date, and zoom indicator */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase backdrop-blur-md border border-white/15 text-white shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.7)' }}
          >
            #{String(index + 1).padStart(2, '0')} • {formatVietnameseDate(event.date)}
          </span>

          <motion.div
            animate={{
              scale: isHovered ? 1 : 0.85,
              opacity: isHovered ? 1 : 0,
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-950 shadow-lg"
            style={{ backgroundColor: accent }}
          >
            <Maximize2 className="w-4 h-4 stroke-[2.5]" />
          </motion.div>
        </div>

        {/* Bottom caption reveal */}
        <motion.div
          animate={{
            y: isHovered ? 0 : 8,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="absolute bottom-0 inset-x-0 p-4 sm:p-5 flex flex-col justify-end"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="w-2 h-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: accent }}
            />
            <span
              className="text-xs font-semibold uppercase tracking-wider truncate"
              style={{ color: accent }}
            >
              {event.title}
            </span>
          </div>

          <p className="text-white font-medium text-sm sm:text-base leading-snug line-clamp-2 drop-shadow">
            {photo.caption || 'Khoảnh khắc đáng nhớ tại sự kiện'}
          </p>

          <motion.div
            initial={false}
            animate={{
              height: isHovered ? 'auto' : 0,
              opacity: isHovered ? 1 : 0,
              marginTop: isHovered ? 10 : 0,
            }}
            className="overflow-hidden flex items-center justify-between text-xs text-slate-300 border-t border-white/15 pt-2"
          >
            <span className="flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
              <span className="truncate">{event.location || 'Sự kiện nội bộ'}</span>
            </span>
            <span
              className="font-semibold shrink-0 ml-2 flex items-center gap-1"
              style={{ color: accent }}
            >
              <Eye className="w-3.5 h-3.5" /> Phóng to
            </span>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};
