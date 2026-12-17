import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Crop,
  FolderPlus,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { QUICK_SAMPLE_PHOTOS, THEME_PALETTE } from '../constants/initialEvents';
import {
  api,
  ApiError,
  type AuthStatusResponse,
  type PublicUser,
} from '../services/api';
import type { AddPhotosPayload, EventPhoto, TimelineEvent } from '../types/timeline';
import { formatVietnameseDate, isSafeImageUrl } from '../utils/date';
import { AdminAuthGate } from './AdminAuthGate';
import { EditorManagerPanel } from './EditorManagerPanel';
import { ImageCropModal } from './ImageCropModal';

interface AdminDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  events: TimelineEvent[];
  authToken: string | null;
  onAuthTokenChange: (token: string | null) => void;
  onAddPhotosToEvent: (payload: AddPhotosPayload) => Promise<void>;
  onUpdatePhotoUrl: (
    eventId: string,
    photoId: string,
    newUrl: string
  ) => Promise<void>;
  onDeletePhoto: (eventId: string, photoId: string) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onResetDefault: () => Promise<void>;
}

type CropTarget =
  | { kind: 'new-file'; file: File; objectUrl: string; caption: string }
  | { kind: 'staged'; index: number; photo: EventPhoto }
  | { kind: 'existing'; eventId: string; photo: EventPhoto };

const compressImageToBlob = (file: File): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể giải mã hình ảnh'));
    };
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const canvas = document.createElement('canvas');
      const MAX_W = 1920;
      const scale = Math.min(1, MAX_W / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const targetMime =
        file.type === 'image/png' && file.size < 1_500_000
          ? 'image/png'
          : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Không thể nén ảnh'));
            return;
          }
          resolve(blob);
        },
        targetMime,
        0.86
      );
    };
    img.src = objectUrl;
  });

export const AdminDrawer: React.FC<AdminDrawerProps> = ({
  isOpen,
  onClose,
  events,
  authToken,
  onAuthTokenChange,
  onAddPhotosToEvent,
  onUpdatePhotoUrl,
  onDeletePhoto,
  onDeleteEvent,
  onResetDefault,
}) => {
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'photos' | 'editors'>('photos');

  const [dateInput, setDateInput] = useState('2026-12-15');
  const [eventTitle, setEventTitle] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [selectedColor, setSelectedColor] = useState('#38bdf8');
  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [stagedPhotos, setStagedPhotos] = useState<EventPhoto[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');
  const [manageDateFilter, setManageDateFilter] = useState('ALL');
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setCheckingAuth(true);
    setErrorFeedback('');

    api
      .getAuthStatus(authToken)
      .then((status) => {
        if (cancelled) return;
        setAuthStatus(status);
        if (!status.authenticated && authToken) {
          onAuthTokenChange(null);
        }
        if (status.user?.role !== 'admin') {
          setActiveTab('photos');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorFeedback(
          err instanceof Error
            ? err.message
            : 'Không thể kết nối máy chủ xác thực.'
        );
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, authToken, onAuthTokenChange]);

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

  const handleAuthenticated = (token: string, user: PublicUser) => {
    onAuthTokenChange(token);
    setAuthStatus((prev) => ({
      configured: true,
      authenticated: true,
      user,
      hasMultipleUsers: prev?.hasMultipleUsers ?? false,
      storageMode: prev?.storageMode ?? 'local-json',
    }));
    if (user.role !== 'admin') {
      setActiveTab('photos');
    }
  };

  const handleLogout = () => {
    const tokenToRevoke = authToken;
    onAuthTokenChange(null);
    setActiveTab('photos');
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false, user: null } : null
    );
    if (tokenToRevoke) {
      void api.logout(tokenToRevoke).catch(() => {
        // Token already cleared from memory
      });
    }
  };

  const closeCropModal = () => {
    if (cropTarget?.kind === 'new-file') {
      URL.revokeObjectURL(cropTarget.objectUrl);
    }
    setCropTarget(null);
  };

  const uploadSingleFileAsOriginal = async (file: File, caption: string) => {
    if (!authToken) return;
    setUploadingFiles(true);
    setErrorFeedback('');
    try {
      const blob = await compressImageToBlob(file);
      const { url } = await api.uploadMedia(blob, authToken);
      setStagedPhotos((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}-0`,
          url,
          caption,
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      setErrorFeedback(
        err instanceof Error ? err.message : 'Không thể tải ảnh lên.'
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleConfirmCrop = async (blob: Blob) => {
    if (!cropTarget || !authToken) return;
    setErrorFeedback('');
    try {
      const { url } = await api.uploadMedia(blob, authToken);

      if (cropTarget.kind === 'new-file') {
        setStagedPhotos((prev) => [
          ...prev,
          {
            id: `temp-${Date.now()}-crop`,
            url,
            caption: cropTarget.caption,
          },
        ]);
      } else if (cropTarget.kind === 'staged') {
        setStagedPhotos((prev) =>
          prev.map((item, i) =>
            i === cropTarget.index ? { ...item, url } : item
          )
        );
      } else if (cropTarget.kind === 'existing') {
        await onUpdatePhotoUrl(cropTarget.eventId, cropTarget.photo.id, url);
        setSaveFeedback('Đã cập nhật ảnh sau khi cắt!');
        window.setTimeout(() => setSaveFeedback(''), 3000);
      }

      closeCropModal();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        closeCropModal();
        handleLogout();
        return;
      }
      throw err;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !authToken) return;
    setErrorFeedback('');

    // Single photo selected -> open interactive darkroom crop modal right away
    if (files.length === 1) {
      const file = files[0];
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const objectUrl = URL.createObjectURL(file);
      setCropTarget({
        kind: 'new-file',
        file,
        objectUrl,
        caption: captionInput.trim() || cleanName || 'Khoảnh khắc sự kiện',
      });
      e.target.value = '';
      return;
    }

    // Multiple photos selected -> upload batch immediately (each staged photo still has a Crop button)
    setUploadingFiles(true);
    const processed: EventPhoto[] = [];
    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        try {
          const blob = await compressImageToBlob(file);
          const { url } = await api.uploadMedia(blob, authToken);
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          processed.push({
            id: `temp-${Date.now()}-${idx}`,
            url,
            caption: captionInput.trim() || cleanName || 'Khoảnh khắc sự kiện',
          });
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            handleLogout();
            return;
          }
          setErrorFeedback(
            err instanceof Error
              ? err.message
              : 'Một số tệp không phải ảnh hợp lệ và đã được bỏ qua.'
          );
        }
      }

      if (processed.length > 0) {
        setStagedPhotos((prev) => [...prev, ...processed]);
      }
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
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
      setErrorFeedback(
        'Vui lòng nhập đường dẫn ảnh hợp lệ bắt đầu bằng https:// hoặc http://'
      );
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

  const handleSaveAll = async () => {
    if (!dateInput || stagedPhotos.length === 0 || saving) return;
    setSaving(true);
    setErrorFeedback('');
    try {
      await onAddPhotosToEvent({
        date: dateInput,
        title: eventTitle.trim() || `Sự Kiện Ngày ${formatVietnameseDate(dateInput)}`,
        location: eventLocation.trim() || 'Việt Nam',
        themeColor: selectedColor,
        photos: stagedPhotos,
      });
      setStagedPhotos([]);
      setSaveFeedback('Đã lưu thành công và đồng bộ lên Timeline!');
      window.setTimeout(() => setSaveFeedback(''), 3000);
    } catch (err) {
      setErrorFeedback(
        err instanceof Error ? err.message : 'Không thể lưu ảnh lúc này.'
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredEvents =
    manageDateFilter === 'ALL'
      ? [...events].reverse()
      : events.filter((e) => e.id === manageDateFilter);

  const isUnlocked = Boolean(authStatus?.authenticated && authToken);
  const currentUser = authStatus?.user ?? null;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-zinc-950/95 backdrop-blur-2xl border-l border-white/12 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-black/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-white">
                    Quản Trị Ảnh & Sự Kiện
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {isUnlocked && currentUser
                      ? `${currentUser.username} · ${currentUser.role === 'admin' ? 'Admin' : 'Editor'}`
                      : authStatus?.configured
                        ? 'Yêu cầu mã OTP để truy cập'
                        : 'Cài đặt bảo mật lần đầu'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isUnlocked && isAdmin && (
                  <button
                    type="button"
                    onClick={() => void onResetDefault()}
                    title="Khôi phục dữ liệu mẫu"
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-medium text-zinc-300 border border-white/10 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Dữ liệu mẫu
                  </button>
                )}

                {isUnlocked && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Đăng xuất"
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/12 text-zinc-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng quản trị"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Admin-only Segmented Tab Switcher (Photos vs Editors) */}
            {isUnlocked && isAdmin && (
              <div className="px-6 pt-4 pb-2 border-b border-white/[0.06]">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setActiveTab('photos')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === 'photos'
                        ? 'bg-white text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Kho ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('editors')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === 'editors'
                        ? 'bg-white text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" /> Biên tập viên
                  </button>
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {checkingAuth ? (
                <div className="h-64 flex flex-col items-center justify-center gap-3 text-zinc-400 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-white/70" />
                  <span>Đang kiểm tra trạng thái xác thực...</span>
                </div>
              ) : !authStatus ? (
                <div className="max-w-sm mx-auto py-12 text-center space-y-4">
                  <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-4 py-3">
                    {errorFeedback || 'Không thể kết nối máy chủ xác thực.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckingAuth(true);
                      setErrorFeedback('');
                      api
                        .getAuthStatus(authToken)
                        .then((status) => setAuthStatus(status))
                        .catch((err) =>
                          setErrorFeedback(
                            err instanceof Error
                              ? err.message
                              : 'Không thể kết nối máy chủ xác thực.'
                          )
                        )
                        .finally(() => setCheckingAuth(false));
                    }}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs cursor-pointer"
                  >
                    Thử kết nối lại
                  </button>
                </div>
              ) : !isUnlocked ? (
                <AdminAuthGate
                  configured={authStatus.configured}
                  hasMultipleUsers={authStatus.hasMultipleUsers}
                  onAuthenticated={handleAuthenticated}
                />
              ) : isAdmin && activeTab === 'editors' && authToken ? (
                <EditorManagerPanel
                  authToken={authToken}
                  onSessionExpired={handleLogout}
                />
              ) : (
                <div className="space-y-7">
                  {/* Section 1: Add photos by date */}
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-white font-semibold text-sm">
                      <FolderPlus className="w-4 h-4 text-zinc-400" />
                      <span>1. Nhập ngày & thông tin sự kiện</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Ngày diễn ra sự kiện *
                        </label>
                        <input
                          type="date"
                          value={dateInput}
                          onChange={(e) => setDateInput(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-white/40 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Màu chủ đạo sự kiện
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
                        <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Tên sự kiện *
                        </label>
                        <input
                          type="text"
                          placeholder="VD: Lễ Ra Mắt Sản Phẩm Mới..."
                          value={eventTitle}
                          onChange={(e) => setEventTitle(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-white/40 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Địa điểm tổ chức
                        </label>
                        <input
                          type="text"
                          placeholder="VD: Trung tâm Hội nghị..."
                          value={eventLocation}
                          onChange={(e) => setEventLocation(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-white/40 transition-colors"
                        />
                      </div>
                    </div>

                    {/* Multi-photo upload & URL input */}
                    <div className="pt-2 border-t border-white/10 space-y-3">
                      <label className="block text-xs font-medium text-zinc-300">
                        Thêm ảnh vào sự kiện (Tải từ máy hoặc dán URL)
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label
                          className={`cursor-pointer rounded-xl border border-dashed border-white/25 hover:border-white/50 bg-white/[0.03] hover:bg-white/[0.06] p-4 flex flex-col items-center justify-center text-center transition-all group ${
                            uploadingFiles ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {uploadingFiles ? (
                            <Loader2 className="w-5 h-5 text-white/80 mb-1.5 animate-spin" />
                          ) : (
                            <Upload className="w-5 h-5 text-white/80 mb-1.5 group-hover:-translate-y-0.5 transition-transform" />
                          )}
                          <span className="text-xs font-semibold text-white">
                            {uploadingFiles
                              ? 'Đang tải ảnh lên...'
                              : 'Chọn ảnh từ thiết bị'}
                          </span>
                          <span className="text-[11px] text-zinc-400 mt-0.5">
                            JPG, PNG, WEBP (Full HD tối ưu)
                          </span>
                          <input
                            type="file"
                            multiple
                            disabled={uploadingFiles}
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(ev) => void handleFileUpload(ev)}
                            className="hidden"
                          />
                        </label>

                        <div className="rounded-xl bg-black/40 border border-white/10 p-3 flex flex-col justify-between gap-2">
                          <input
                            type="text"
                            placeholder="Chú thích cho ảnh..."
                            value={captionInput}
                            onChange={(e) => setCaptionInput(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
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
                              className="flex-1 px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
                            />
                            <button
                              type="button"
                              onClick={handleAddUrl}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <LinkIcon className="w-3.5 h-3.5" /> Thêm
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Quick sample picker */}
                      <div>
                        <span className="text-[11px] text-zinc-400 block mb-1.5">
                          Hoặc chọn nhanh ảnh mẫu:
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {QUICK_SAMPLE_PHOTOS.map((sample, idx) => (
                            <button
                              key={sample.url}
                              type="button"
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
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Plus className="w-5 h-5 text-white" />
                              </div>
                            </button>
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
                          <span className="text-xs font-semibold text-emerald-400">
                            Ảnh chuẩn bị thêm ({stagedPhotos.length}):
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
                              className="relative rounded-xl overflow-hidden bg-black/60 border border-white/15"
                            >
                              <img
                                src={item.url}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-full h-20 object-cover"
                              />
                              <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCropTarget({
                                      kind: 'staged',
                                      index: idx,
                                      photo: item,
                                    })
                                  }
                                  title="Cắt ảnh này"
                                  aria-label="Cắt ảnh chờ"
                                  className="p-1 rounded-full bg-black/75 hover:bg-white hover:text-zinc-950 text-white transition-colors cursor-pointer"
                                >
                                  <Crop className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStagedPhotos((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  aria-label="Gỡ ảnh chờ"
                                  className="p-1 rounded-full bg-black/75 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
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
                                className="w-full px-2 py-1 text-[11px] bg-black/80 text-zinc-200 border-t border-white/10 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleSaveAll()}
                          className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-50 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          {saving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          )}
                          Lưu {stagedPhotos.length} ảnh vào ngày{' '}
                          {formatVietnameseDate(dateInput)}
                        </button>
                      </div>
                    )}

                    {saveFeedback && (
                      <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-medium text-center">
                        {saveFeedback}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Manage existing photos by date */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-zinc-400" />
                        2. Kho ảnh theo mốc ngày ({events.length} ngày)
                      </h3>

                      <select
                        value={manageDateFilter}
                        onChange={(e) => setManageDateFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none"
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
                          className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs text-zinc-400">
                                <span className="font-cinema-mono text-zinc-200">
                                  {formatVietnameseDate(evt.date)}
                                </span>
                                <span className="mx-1.5">·</span>
                                <span>{evt.photos.length} ảnh</span>
                              </p>
                              <h4 className="text-sm font-semibold text-white mt-0.5">
                                {evt.title}
                              </h4>
                            </div>

                            {events.length > 1 && (
                              <button
                                type="button"
                                onClick={() => void onDeleteEvent(evt.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa ngày
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                            {evt.photos.map((photo) => (
                              <div
                                key={photo.id}
                                className="relative group rounded-xl overflow-hidden aspect-[4/3] bg-black/50 border border-white/10"
                              >
                                <img
                                  src={photo.url}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCropTarget({
                                        kind: 'existing',
                                        eventId: evt.id,
                                        photo,
                                      })
                                    }
                                    title="Cắt & căn chỉnh ảnh này"
                                    aria-label="Cắt ảnh"
                                    className="p-1.5 rounded-lg bg-black/80 hover:bg-white text-white hover:text-zinc-950 shadow-lg transition-colors cursor-pointer"
                                  >
                                    <Crop className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void onDeletePhoto(evt.id, photo.id)}
                                    title="Xóa ảnh này"
                                    aria-label="Xóa ảnh"
                                    className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white shadow-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>

          {cropTarget && (
            <ImageCropModal
              imageSrc={
                cropTarget.kind === 'new-file'
                  ? cropTarget.objectUrl
                  : cropTarget.photo.url
              }
              title={
                cropTarget.kind === 'existing'
                  ? 'Cắt lại ảnh trong kho'
                  : 'Cắt & căn chỉnh ảnh trước khi tải lên'
              }
              allowSkipOriginal={cropTarget.kind === 'new-file'}
              onCancel={closeCropModal}
              onSkipOriginal={
                cropTarget.kind === 'new-file'
                  ? () => {
                      const { file, caption } = cropTarget;
                      closeCropModal();
                      void uploadSingleFileAsOriginal(file, caption);
                    }
                  : undefined
              }
              onConfirm={handleConfirmCrop}
            />
          )}
        </>
      )}
    </AnimatePresence>
  );
};
