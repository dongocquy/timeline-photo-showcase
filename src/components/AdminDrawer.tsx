import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  FolderPlus,
  Image as ImageIcon,
  Link as LinkIcon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { QUICK_SAMPLE_PHOTOS, THEME_PALETTE } from '../data/initialEvents';
import type { AddPhotosPayload, EventPhoto, TimelineEvent } from '../types/timeline';
import { formatVietnameseDate, isSafeImageUrl } from '../utils/date';

interface AdminDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  events: TimelineEvent[];
  onAddPhotosToEvent: (payload: AddPhotosPayload) => void;
  onDeletePhoto: (eventId: string, photoId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onResetDefault: () => void;
}

const compressImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result !== 'string') {
        reject(new Error('Định dạng ảnh không hợp lệ'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Không thể giải mã hình ảnh'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_W = 1100;
        const scale = Math.min(1, MAX_W / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

export const AdminDrawer: React.FC<AdminDrawerProps> = ({
  isOpen,
  onClose,
  events,
  onAddPhotosToEvent,
  onDeletePhoto,
  onDeleteEvent,
  onResetDefault,
}) => {
  const [dateInput, setDateInput] = useState('2026-12-15');
  const [eventTitle, setEventTitle] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [selectedColor, setSelectedColor] = useState('#38bdf8');
  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [stagedPhotos, setStagedPhotos] = useState<EventPhoto[]>([]);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [manageDateFilter, setManageDateFilter] = useState('ALL');

  useEffect(() => {
    const existing = events.find((e) => e.date === dateInput);
    if (existing) {
      setEventTitle(existing.title);
      setEventLocation(existing.location || '');
      setSelectedColor(existing.themeColor || '#38bdf8');
    } else {
      setEventTitle('');
      setEventLocation('');
    }
  }, [dateInput, events]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setErrorFeedback('');

    const processed: EventPhoto[] = [];
    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      try {
        const dataUrl = await compressImageFile(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        processed.push({
          id: `temp-${Date.now()}-${idx}`,
          url: dataUrl,
          caption: captionInput.trim() || cleanName || 'Khoảnh khắc sự kiện',
        });
      } catch {
        setErrorFeedback('Một số tệp không phải ảnh hợp lệ và đã được bỏ qua.');
      }
    }

    if (processed.length > 0) {
      setStagedPhotos((prev) => [...prev, ...processed]);
    }
    e.target.value = '';
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setErrorFeedback('');

    const urls = urlInput
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean);

    const validUrls = urls.filter(isSafeImageUrl);
    if (validUrls.length === 0) {
      setErrorFeedback('Vui lòng nhập đường dẫn ảnh hợp lệ bắt đầu bằng https:// hoặc http://');
      return;
    }

    const newItems: EventPhoto[] = validUrls.map((u, i) => ({
      id: `temp-url-${Date.now()}-${i}`,
      url: u,
      caption: captionInput.trim() || 'Hình ảnh sự kiện nổi bật',
    }));

    setStagedPhotos((prev) => [...prev, ...newItems]);
    setUrlInput('');
    setCaptionInput('');
  };

  const handleSaveAll = () => {
    if (!dateInput || stagedPhotos.length === 0) return;
    onAddPhotosToEvent({
      date: dateInput,
      title: eventTitle.trim() || `Sự Kiện Ngày ${formatVietnameseDate(dateInput)}`,
      location: eventLocation.trim() || 'Việt Nam',
      themeColor: selectedColor,
      photos: stagedPhotos,
    });
    setStagedPhotos([]);
    setErrorFeedback('');
    setSaveFeedback('Đã lưu thành công và cập nhật lên Timeline!');
    window.setTimeout(() => setSaveFeedback(''), 3000);
  };

  const filteredEvents =
    manageDateFilter === 'ALL'
      ? [...events].reverse()
      : events.filter((e) => e.id === manageDateFilter);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-slate-900/95 backdrop-blur-2xl border-l border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Admin Header */}
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Quản Trị Dòng Thời Gian & Sự Kiện
                  </h2>
                  <p className="text-xs text-slate-400">
                    Thêm ảnh theo ngày, tự động đồng bộ lên Timeline trình chiếu
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onResetDefault}
                  title="Khôi phục dữ liệu mẫu ban đầu"
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-xs font-medium text-slate-300 border border-white/10 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Dữ liệu mẫu
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  aria-label="Đóng quản trị"
                  className="p-2 rounded-xl bg-white/10 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* Section 1: Add photos by date */}
              <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-5 space-y-4">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase tracking-wider">
                  <FolderPlus className="w-4 h-4" />
                  <span>1. Nhập Ngày & Thông Tin Sự Kiện</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Chọn ngày diễn ra sự kiện *
                    </label>
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Màu ánh sáng chủ đạo sự kiện
                    </label>
                    <div className="flex items-center gap-2.5 h-[42px]">
                      {THEME_PALETTE.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          aria-label={`Chọn màu ${color}`}
                          className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                            selectedColor === color
                              ? 'scale-125 ring-2 ring-white'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Tên sự kiện trong ngày *
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Lễ Ra Mắt Sản Phẩm Mới..."
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Địa điểm tổ chức
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Trung tâm Hội nghị..."
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>
                </div>

                {/* Multi-photo upload & URL input */}
                <div className="pt-2 border-t border-white/10 space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Thêm nhiều ảnh vào sự kiện này (Tải từ máy hoặc dán URL)
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="cursor-pointer rounded-xl border-2 border-dashed border-sky-400/40 hover:border-sky-400 bg-sky-500/10 hover:bg-sky-500/15 p-4 flex flex-col items-center justify-center text-center transition-all group">
                      <Upload className="w-6 h-6 text-sky-400 mb-1.5 group-hover:-translate-y-1 transition-transform" />
                      <span className="text-xs font-bold text-white">
                        Chọn nhiều ảnh từ máy tính
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        Hỗ trợ JPG, PNG, WEBP (tự tối ưu dung lượng)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3 flex flex-col justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Chú thích cho ảnh..."
                        value={captionInput}
                        onChange={(e) => setCaptionInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Dán link URL ảnh (https://...)"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddUrl();
                            }
                          }}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                        />
                        <button
                          type="button"
                          onClick={handleAddUrl}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <LinkIcon className="w-3.5 h-3.5" /> Thêm
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick sample picker */}
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1.5">
                      Hoặc bấm chọn nhanh ảnh mẫu chất lượng cao:
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {QUICK_SAMPLE_PHOTOS.map((sample, idx) => (
                        <motion.button
                          key={sample.url}
                          type="button"
                          whileHover={{ scale: 1.06, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setStagedPhotos((prev) => [
                              ...prev,
                              {
                                id: `sample-${Date.now()}-${idx}`,
                                url: sample.url,
                                caption: captionInput.trim() || sample.caption,
                              },
                            ])
                          }
                          className="relative h-14 rounded-lg overflow-hidden border border-white/15 group cursor-pointer"
                        >
                          <img
                            src={sample.url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Plus className="w-5 h-5 text-white" />
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                {errorFeedback && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-medium">
                    {errorFeedback}
                  </div>
                )}

                {/* Staged photos waiting to save */}
                {stagedPhotos.length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400">
                        Ảnh chuẩn bị thêm ({stagedPhotos.length} ảnh):
                      </span>
                      <button
                        type="button"
                        onClick={() => setStagedPhotos([])}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        Xóa danh sách chờ
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
                      {stagedPhotos.map((item, idx) => (
                        <div
                          key={item.id}
                          className="relative rounded-xl overflow-hidden bg-slate-900 border border-white/15 group"
                        >
                          <img
                            src={item.url}
                            alt=""
                            className="w-full h-20 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setStagedPhotos((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label="Gỡ ảnh chờ"
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white shadow cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <input
                            type="text"
                            value={item.caption}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStagedPhotos((prev) =>
                                prev.map((p, i) =>
                                  i === idx ? { ...p, caption: val } : p
                                )
                              );
                            }}
                            className="w-full px-2 py-1 text-[11px] bg-slate-950 text-slate-200 border-t border-white/10 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ y: 4 }}
                      onClick={handleSaveAll}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-[0_5px_0_#9a3412] active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                      Lưu {stagedPhotos.length} Ảnh Vào Ngày{' '}
                      {formatVietnameseDate(dateInput)}
                    </motion.button>
                  </div>
                )}

                {saveFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold text-center"
                  >
                    {saveFeedback}
                  </motion.div>
                )}
              </div>

              {/* Section 2: Manage & Delete existing photos by date */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-sky-400" />
                    2. Kho Ảnh Theo Mốc Ngày ({events.length} ngày)
                  </h3>

                  <select
                    value={manageDateFilter}
                    onChange={(e) => setManageDateFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="ALL">Tất cả các ngày</option>
                    {[...events].reverse().map((e) => (
                      <option key={e.id} value={e.id}>
                        {formatVietnameseDate(e.date)} - {e.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-4">
                  {filteredEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: evt.themeColor }}
                            />
                            <span className="text-xs font-bold text-amber-300">
                              {formatVietnameseDate(evt.date)}
                            </span>
                            <span className="text-xs text-slate-500">
                              ({evt.photos.length} ảnh)
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white mt-0.5">
                            {evt.title}
                          </h4>
                        </div>

                        {events.length > 1 && (
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.05, rotate: [-1, 1, -1, 0] }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => onDeleteEvent(evt.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Xóa ngày
                          </motion.button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {evt.photos.map((photo) => (
                          <div
                            key={photo.id}
                            className="relative group rounded-xl overflow-hidden aspect-[4/3] bg-slate-900 border border-white/10"
                          >
                            <img
                              src={photo.url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => onDeletePhoto(evt.id, photo.id)}
                              title="Xóa ảnh này"
                              className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity shadow-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
