import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { AdminDrawer } from './components/AdminDrawer';
import { CinemaReelStage } from './components/CinemaReelStage';
import { CoverflowStage3D } from './components/CoverflowStage3D';
import { FullscreenLightbox } from './components/FullscreenLightbox';
import { InteractiveBottomTimeline } from './components/InteractiveBottomTimeline';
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

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'cinema', label: 'Ký Ức' },
  { id: 'grid', label: 'Tất Cả' },
  { id: 'carousel', label: '3D' },
];

export default function App() {
  const [events, setEvents] = useState<TimelineEvent[]>(loadInitialEvents);
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    const initial = loadInitialEvents();
    return initial[initial.length - 1]?.id || '';
  });

  const [viewMode, setViewMode] = useState<ViewMode>('cinema');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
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

  const currentPhotos = currentEvent?.photos || [];
  const safePhotoIndex =
    currentPhotos.length > 0 ? activePhotoIndex % currentPhotos.length : 0;

  useEffect(() => {
    setActivePhotoIndex(0);
    setSlideDirection(1);
    setHoveredPhotoId(null);
  }, [selectedEventId]);

  const handleSelectPhotoIndex = useCallback((index: number, dir: number = 1) => {
    setSlideDirection(dir);
    setActivePhotoIndex(index);
  }, []);

  // Keyboard arrow stepping for Cinema & 3D modes
  useEffect(() => {
    if (lightboxIndex !== null || isAdminOpen || currentPhotos.length <= 1) return;
    if (viewMode === 'grid') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleSelectPhotoIndex((safePhotoIndex + 1) % currentPhotos.length, 1);
      } else if (e.key === 'ArrowLeft') {
        handleSelectPhotoIndex(
          (safePhotoIndex - 1 + currentPhotos.length) % currentPhotos.length,
          -1
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    lightboxIndex,
    isAdminOpen,
    viewMode,
    currentPhotos.length,
    safePhotoIndex,
    handleSelectPhotoIndex,
  ]);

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
      setActivePhotoIndex((prev) => Math.min(prev, Math.max(0, remainingCount - 1)));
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

  // Subtle ambient photo glow for Grid and 3D modes
  const ambientPhoto = useMemo(() => {
    if (hoveredPhotoId) {
      const hovered = currentPhotos.find((p) => p.id === hoveredPhotoId);
      if (hovered) return hovered;
    }
    return currentPhotos[safePhotoIndex] || currentPhotos[0];
  }, [hoveredPhotoId, currentPhotos, safePhotoIndex]);

  return (
    <div className="min-h-screen bg-black text-zinc-100 relative overflow-x-hidden selection:bg-white selection:text-black">
      {/* Live ambient photo glow behind Grid & 3D modes */}
      {viewMode !== 'cinema' && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <AnimatePresence mode="sync">
            {ambientPhoto && (
              <motion.img
                key={`ambient-${ambientPhoto.id}`}
                src={ambientPhoto.url}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.24 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
                className="absolute inset-0 w-full h-full object-cover blur-[80px] scale-110 saturate-150"
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-black/68" />
        </div>
      )}

      {/* Whisper-quiet iOS / visionOS Floating Top Bar */}
      <header className="fixed top-0 inset-x-0 z-30 pointer-events-none">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 pt-4 sm:pt-5 flex items-center justify-between gap-4">
          {/* Zone 1: Clean single-line wordmark */}
          <a
            href="#stage"
            onClick={(e) => {
              e.preventDefault();
              setViewMode('cinema');
            }}
            className="pointer-events-auto text-sm sm:text-base font-semibold tracking-tight text-white/90 hover:text-white transition-colors drop-shadow whitespace-nowrap shrink-0"
          >
            Timeline Showcase
          </a>

          {/* Zone 2: Single sleek iOS frosted glass mode switcher */}
          <nav
            aria-label="Chế độ xem"
            className="pointer-events-auto inline-flex items-center p-1 rounded-full ios-glass"
          >
            {VIEW_MODES.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  className={`relative px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-zinc-950 font-semibold' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ios-mode-thumb"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single whisper-clean floating glass '+' button for Admin */}
          <button
            type="button"
            title="Quản trị ảnh"
            aria-label="Quản trị ảnh"
            onClick={() => setIsAdminOpen(true)}
            className="pointer-events-auto w-9 h-9 sm:w-10 sm:h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {storageWarning && (
          <div className="max-w-lg mx-auto mt-3 px-4">
            <div className="pointer-events-auto px-4 py-2 rounded-full ios-glass text-amber-200 text-xs text-center">
              {storageWarning}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Stage */}
      <main id="stage" className="relative z-10 w-full">
        <AnimatePresence mode="wait">
          {viewMode === 'cinema' && (
            <motion.div
              key={`cinema-${currentEvent.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <CinemaReelStage
                event={currentEvent}
                photos={currentPhotos}
                activeIndex={safePhotoIndex}
                direction={slideDirection}
                onSelectIndex={handleSelectPhotoIndex}
                onOpenLightbox={(idx) => setLightboxIndex(idx)}
              />
            </motion.div>
          )}

          {viewMode === 'grid' && (
            <motion.div
              key={`grid-${currentEvent.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[1640px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-28 space-y-6"
            >
              {/* Quiet editorial heading */}
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs sm:text-[13px] text-white/60">
                  {formatVietnameseDate(currentEvent.date)}
                  <span className="mx-2 text-white/30">·</span>
                  <span>{currentEvent.location}</span>
                </p>
                <h1 className="font-cinema-display text-2xl sm:text-4xl font-semibold text-white leading-tight">
                  {currentEvent.title}
                </h1>
              </div>

              {/* Airy Apple Photos Bento Grid */}
              <div
                className={`grid gap-4 sm:gap-5 ${
                  currentPhotos.length === 1
                    ? 'grid-cols-1'
                    : currentPhotos.length === 2
                      ? 'grid-cols-1 lg:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 auto-rows-[minmax(250px,1fr)]'
                }`}
              >
                {currentPhotos.map((photo, idx) => (
                  <PhotoCard3D
                    key={photo.id}
                    photo={photo}
                    event={currentEvent}
                    index={idx}
                    featured={idx === 0 && currentPhotos.length >= 3}
                    isHovered={hoveredPhotoId === photo.id}
                    anyHovered={hoveredPhotoId !== null}
                    onHoverStart={() => setHoveredPhotoId(photo.id)}
                    onHoverEnd={() => setHoveredPhotoId(null)}
                    onClick={() => setLightboxIndex(idx)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {viewMode === 'carousel' && (
            <motion.div
              key={`carousel-${currentEvent.id}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <CoverflowStage3D
                event={currentEvent}
                photos={currentPhotos}
                activeIndex={safePhotoIndex}
                onSelectIndex={handleSelectPhotoIndex}
                onOpenLightbox={(idx) => setLightboxIndex(idx)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Airy iPhone-Style Floating Bottom Timeline Pill */}
      <InteractiveBottomTimeline
        events={events}
        selectedEventId={currentEvent.id}
        onSelectEvent={(id) => setSelectedEventId(id)}
      />

      {/* Fullscreen Swipeable Lightbox */}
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
