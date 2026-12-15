import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Grid,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AdminDrawer } from './components/AdminDrawer';
import { FullscreenLightbox } from './components/FullscreenLightbox';
import { InteractiveBottomTimeline } from './components/InteractiveBottomTimeline';
import { MagneticButton } from './components/MagneticButton';
import { PhotoCard3D } from './components/PhotoCard3D';
import { INITIAL_EVENTS, STORAGE_KEY } from './data/initialEvents';
import type { AddPhotosPayload, TimelineEvent, ViewMode } from './types/timeline';
import { formatVietnameseDate } from './utils/date';

const sortEventsAscending = (list: TimelineEvent[]): TimelineEvent[] =>
  [...list].sort((a, b) => a.date.localeCompare(b.date));

const loadInitialEvents = (): TimelineEvent[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sortEventsAscending(parsed as TimelineEvent[]);
      }
    }
  } catch (err) {
    console.error('Lỗi đọc dữ liệu localStorage:', err);
  }
  return sortEventsAscending(INITIAL_EVENTS);
};

export default function App() {
  const [events, setEvents] = useState<TimelineEvent[]>(loadInitialEvents);

  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    const initial = loadInitialEvents();
    return initial[initial.length - 1]?.id || '';
  });

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [hoveredPhotoId, setHoveredPhotoId] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [storageWarning, setStorageWarning] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
      setStorageWarning('');
    } catch (err) {
      console.error('Không thể lưu vào localStorage:', err);
      setStorageWarning(
        'Bộ nhớ trình duyệt đã đầy — hãy xóa bớt ảnh tải từ máy hoặc dùng link URL ảnh.'
      );
    }
  }, [events]);

  const currentEvent = useMemo<TimelineEvent>(() => {
    return (
      events.find((e) => e.id === selectedEventId) ||
      events[events.length - 1] ||
      INITIAL_EVENTS[0]
    );
  }, [events, selectedEventId]);

  useEffect(() => {
    setCarouselIndex(0);
    setHoveredPhotoId(null);
  }, [selectedEventId]);

  const handleAddPhotosToEvent = ({
    date,
    title,
    location,
    themeColor,
    photos,
  }: AddPhotosPayload) => {
    const existing = events.find((e) => e.date === date);
    const targetId = existing ? existing.id : `evt-${date}-${Date.now()}`;

    setEvents((prev) => {
      const existingIdx = prev.findIndex((e) => e.date === date);
      let updated: TimelineEvent[];

      if (existingIdx > -1) {
        updated = prev.map((evt, i) =>
          i === existingIdx
            ? {
                ...evt,
                title: title || evt.title,
                location: location || evt.location,
                themeColor: themeColor || evt.themeColor,
                photos: [...evt.photos, ...photos],
              }
            : evt
        );
      } else {
        updated = [
          ...prev,
          {
            id: targetId,
            date,
            title,
            location,
            themeColor,
            photos,
          },
        ];
      }

      return sortEventsAscending(updated);
    });

    setSelectedEventId(targetId);
  };

  const handleDeletePhoto = (eventId: string, photoId: string) => {
    const updated = events
      .map((evt) =>
        evt.id === eventId
          ? { ...evt, photos: evt.photos.filter((p) => p.id !== photoId) }
          : evt
      )
      .filter((evt) => evt.photos.length > 0);

    if (updated.length === 0) return;

    setEvents(updated);
    if (!updated.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(updated[updated.length - 1].id);
    } else if (eventId === currentEvent.id) {
      const remainingCount =
        updated.find((e) => e.id === eventId)?.photos.length ?? 1;
      setCarouselIndex((prev) => Math.min(prev, Math.max(0, remainingCount - 1)));
    }
  };

  const handleDeleteEvent = (eventId: string) => {
    if (events.length <= 1) return;
    const filtered = events.filter((e) => e.id !== eventId);
    setEvents(filtered);
    if (selectedEventId === eventId) {
      setSelectedEventId(filtered[filtered.length - 1].id);
    }
  };

  const handleResetDefault = () => {
    const sorted = sortEventsAscending(INITIAL_EVENTS);
    setEvents(sorted);
    setSelectedEventId(sorted[sorted.length - 1].id);
    setStorageWarning('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  };

  const accentColor = currentEvent?.themeColor || '#38bdf8';
  const currentPhotos = currentEvent?.photos || [];
  const safeCarouselIndex =
    currentPhotos.length > 0 ? carouselIndex % currentPhotos.length : 0;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 relative overflow-x-hidden pb-36 selection:bg-sky-400 selection:text-slate-950">
      {/* Ambient Glow & Dotted Grid Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ backgroundColor: accentColor }}
          transition={{ duration: 1.1 }}
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[460px] rounded-full opacity-20 blur-[140px]"
        />
        <motion.div
          animate={{ backgroundColor: accentColor }}
          transition={{ duration: 1.3 }}
          className="absolute bottom-10 right-10 w-[450px] h-[350px] rounded-full opacity-15 blur-[130px]"
        />
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <motion.span
                key={`date-${currentEvent.id}`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold tracking-wider uppercase border shadow-lg"
                style={{
                  color: accentColor,
                  borderColor: `${accentColor}55`,
                  backgroundColor: `${accentColor}15`,
                }}
              >
                <Calendar className="w-3.5 h-3.5" />
                {formatVietnameseDate(currentEvent.date)}
              </motion.span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {currentEvent.location}
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/5 text-slate-300">
                <Sparkles className="w-3 h-3 text-amber-400" />
                {currentPhotos.length} khoảnh khắc
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.h1
                key={`title-${currentEvent.id}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="text-2xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent"
              >
                {currentEvent.title}
              </motion.h1>
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            <div className="p-1 rounded-2xl bg-slate-900/90 border border-white/15 backdrop-blur-xl flex items-center relative">
              {(
                [
                  { id: 'grid', label: 'Triển Lãm', icon: Grid },
                  { id: 'carousel', label: 'Sân Khấu 3D', icon: Layers },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors z-10 cursor-pointer ${
                      active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="view-mode-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl -z-10"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ y: 4, scale: 0.98 }}
              onClick={() => setIsAdminOpen(true)}
              className="relative px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-[0_5px_0_#92400e,0_12px_25px_rgba(245,158,11,0.35)] active:shadow-none transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
              <span>Quản Trị Ảnh</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950/15 text-[10px] font-black">
                + Thêm
              </span>
            </motion.button>
          </div>
        </div>

        {storageWarning && (
          <div className="mt-3 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs font-medium">
            {storageWarning}
          </div>
        )}
      </header>

      {/* Main Hero Photo Stage */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-3 pb-10">
        <AnimatePresence mode="wait">
          {viewMode === 'grid' ? (
            <motion.div
              key={`grid-${currentEvent.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className={`grid gap-5 sm:gap-6 ${
                currentPhotos.length === 1
                  ? 'grid-cols-1 max-w-3xl mx-auto'
                  : currentPhotos.length === 2
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {currentPhotos.map((photo, idx) => (
                <PhotoCard3D
                  key={photo.id}
                  photo={photo}
                  event={currentEvent}
                  index={idx}
                  viewMode="grid"
                  isHovered={hoveredPhotoId === photo.id}
                  anyHovered={hoveredPhotoId !== null}
                  onHoverStart={() => setHoveredPhotoId(photo.id)}
                  onHoverEnd={() => setHoveredPhotoId(null)}
                  onClick={() => setLightboxIndex(idx)}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key={`carousel-${currentEvent.id}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative py-4"
            >
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                {currentPhotos.length > 1 && (
                  <MagneticButton
                    ariaLabel="Ảnh trước"
                    onClick={() =>
                      setCarouselIndex(
                        (prev) => (prev - 1 + currentPhotos.length) % currentPhotos.length
                      )
                    }
                    className="hidden sm:flex p-3.5 rounded-full bg-slate-900/90 hover:bg-white/15 text-white border border-white/15 shadow-xl shrink-0 z-30 cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </MagneticButton>
                )}

                <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {currentPhotos.length > 1 && (
                    <div className="hidden md:block md:col-span-3 opacity-80 hover:opacity-100 transition-opacity">
                      {(() => {
                        const prevIdx =
                          (safeCarouselIndex - 1 + currentPhotos.length) %
                          currentPhotos.length;
                        const prevPhoto = currentPhotos[prevIdx];
                        return (
                          <PhotoCard3D
                            photo={prevPhoto}
                            event={currentEvent}
                            index={prevIdx}
                            viewMode="grid"
                            isHovered={hoveredPhotoId === prevPhoto.id}
                            anyHovered={hoveredPhotoId !== null}
                            onHoverStart={() => setHoveredPhotoId(prevPhoto.id)}
                            onHoverEnd={() => setHoveredPhotoId(null)}
                            onClick={() => setCarouselIndex(prevIdx)}
                          />
                        );
                      })()}
                    </div>
                  )}

                  <div
                    className={
                      currentPhotos.length > 1
                        ? 'md:col-span-6'
                        : 'md:col-span-12 max-w-3xl mx-auto w-full'
                    }
                  >
                    {currentPhotos[safeCarouselIndex] && (
                      <PhotoCard3D
                        photo={currentPhotos[safeCarouselIndex]}
                        event={currentEvent}
                        index={safeCarouselIndex}
                        viewMode="carousel"
                        isCenterInCarousel={true}
                        isHovered={
                          hoveredPhotoId === currentPhotos[safeCarouselIndex].id
                        }
                        anyHovered={hoveredPhotoId !== null}
                        onHoverStart={() =>
                          setHoveredPhotoId(currentPhotos[safeCarouselIndex].id)
                        }
                        onHoverEnd={() => setHoveredPhotoId(null)}
                        onClick={() => setLightboxIndex(safeCarouselIndex)}
                      />
                    )}
                  </div>

                  {currentPhotos.length > 2 && (
                    <div className="hidden md:block md:col-span-3 opacity-80 hover:opacity-100 transition-opacity">
                      {(() => {
                        const nextIdx = (safeCarouselIndex + 1) % currentPhotos.length;
                        const nextPhoto = currentPhotos[nextIdx];
                        return (
                          <PhotoCard3D
                            photo={nextPhoto}
                            event={currentEvent}
                            index={nextIdx}
                            viewMode="grid"
                            isHovered={hoveredPhotoId === nextPhoto.id}
                            anyHovered={hoveredPhotoId !== null}
                            onHoverStart={() => setHoveredPhotoId(nextPhoto.id)}
                            onHoverEnd={() => setHoveredPhotoId(null)}
                            onClick={() => setCarouselIndex(nextIdx)}
                          />
                        );
                      })()}
                    </div>
                  )}
                </div>

                {currentPhotos.length > 1 && (
                  <MagneticButton
                    ariaLabel="Ảnh tiếp theo"
                    onClick={() =>
                      setCarouselIndex((prev) => (prev + 1) % currentPhotos.length)
                    }
                    className="hidden sm:flex p-3.5 rounded-full bg-slate-900/90 hover:bg-white/15 text-white border border-white/15 shadow-xl shrink-0 z-30 cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </MagneticButton>
                )}
              </div>

              {/* Slide indicators + compact mobile navigation */}
              <div className="flex items-center justify-center gap-3 mt-6">
                {currentPhotos.length > 1 && (
                  <button
                    type="button"
                    aria-label="Ảnh trước"
                    onClick={() =>
                      setCarouselIndex(
                        (prev) => (prev - 1 + currentPhotos.length) % currentPhotos.length
                      )
                    }
                    className="sm:hidden p-2 rounded-full bg-slate-900/90 text-white border border-white/15"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                <div className="flex items-center gap-2">
                  {currentPhotos.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Chọn ảnh ${idx + 1}`}
                      onClick={() => setCarouselIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === safeCarouselIndex
                          ? 'w-8'
                          : 'w-2 bg-slate-600 hover:bg-slate-400'
                      }`}
                      style={{
                        backgroundColor:
                          idx === safeCarouselIndex ? accentColor : undefined,
                      }}
                    />
                  ))}
                </div>

                {currentPhotos.length > 1 && (
                  <button
                    type="button"
                    aria-label="Ảnh tiếp theo"
                    onClick={() =>
                      setCarouselIndex((prev) => (prev + 1) % currentPhotos.length)
                    }
                    className="sm:hidden p-2 rounded-full bg-slate-900/90 text-white border border-white/15"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Interactive Bottom Timeline Scrubber */}
      <InteractiveBottomTimeline
        events={events}
        selectedEventId={currentEvent.id}
        onSelectEvent={(id) => setSelectedEventId(id)}
      />

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <FullscreenLightbox
            photos={currentPhotos}
            event={currentEvent}
            initialIndex={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </AnimatePresence>

      {/* Admin Drawer */}
      <AdminDrawer
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        events={events}
        onAddPhotosToEvent={handleAddPhotosToEvent}
        onDeletePhoto={handleDeletePhoto}
        onDeleteEvent={handleDeleteEvent}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}
