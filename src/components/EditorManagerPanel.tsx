import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Loader2,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api, ApiError, type PublicUser } from '../services/api';

interface EditorManagerPanelProps {
  authToken: string;
  onSessionExpired: () => void;
}

interface ProvisionedEditorQr {
  username: string;
  secret: string;
  qrDataUrl: string;
}

export const EditorManagerPanel: React.FC<EditorManagerPanelProps> = ({
  authToken,
  onSessionExpired,
}) => {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [newUsername, setNewUsername] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [provisionedQr, setProvisionedQr] =
    useState<ProvisionedEditorQr | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const { users: list } = await api.listUsers(authToken);
      setUsers(list);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách tài khoản.'
      );
    } finally {
      setLoadingList(false);
    }
  }, [authToken, onSessionExpired]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleCreateEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newUsername.trim();
    if (!trimmed) return;

    setCreating(true);
    setError('');
    try {
      const res = await api.createEditor(trimmed, authToken);
      setUsers(res.users);
      setNewUsername('');

      const qrDataUrl = await QRCode.toDataURL(res.otpauthUri, {
        width: 220,
        margin: 2,
        color: {
          dark: '#09090b',
          light: '#ffffff',
        },
      });
      setProvisionedQr({
        username: res.user.username,
        secret: res.secret,
        qrDataUrl,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return;
      }
      setError(
        err instanceof Error ? err.message : 'Không thể tạo tài khoản Editor.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEditor = async (userId: string) => {
    setDeletingId(userId);
    setError('');
    try {
      const targetUser = users.find((u) => u.id === userId);
      const { users: updated } = await api.deleteEditor(userId, authToken);
      setUsers(updated);
      if (targetUser && provisionedQr?.username === targetUser.username) {
        setProvisionedQr(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return;
      }
      setError(
        err instanceof Error ? err.message : 'Không thể thu hồi quyền Editor.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopySecret = async () => {
    if (!provisionedQr?.secret) return;
    try {
      await navigator.clipboard.writeText(provisionedQr.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Form to create a new Editor + generate Authenticator QR */}
      <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-4">
        <div className="flex items-center gap-2 text-white font-semibold text-sm">
          <UserPlus className="w-4 h-4 text-zinc-400" />
          <span>Thêm biên tập viên (Editor)</span>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Editor có thể tải lên, chỉnh sửa và xóa ảnh sự kiện, nhưng không thể
          quản lý tài khoản hay đặt lại dữ liệu hệ thống. Mỗi Editor sẽ có một mã
          QR Authenticator riêng.
        </p>

        <form onSubmit={handleCreateEditor} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="Tên đăng nhập (vd: minh.editor)"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40 transition-colors"
          />
          <button
            type="submit"
            disabled={creating || !newUsername.trim()}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-zinc-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            Tạo Editor & Mã QR
          </button>
        </form>

        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}
      </div>

      {/* One-time QR Code Card shown immediately after creating an Editor */}
      {provisionedQr && (
        <div className="rounded-2xl bg-white/[0.05] border border-emerald-400/35 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-300">
                Đã tạo tài khoản Editor thành công
              </p>
              <h4 className="text-sm font-semibold text-white mt-0.5">
                Mã QR Authenticator cho{' '}
                <code className="font-cinema-mono text-emerald-200">
                  {provisionedQr.username}
                </code>
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setProvisionedQr(null)}
              aria-label="Đóng mã QR"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="p-3 rounded-2xl bg-white shadow-xl">
              <img
                src={provisionedQr.qrDataUrl}
                alt={`Mã QR Authenticator cho ${provisionedQr.username}`}
                className="w-[184px] h-[184px] block"
              />
            </div>

            <div className="w-full space-y-1.5">
              <p className="text-[11px] text-zinc-400 text-center">
                Khóa bí mật thủ công (chỉ hiển thị một lần duy nhất — hãy cho
                Editor quét ngay):
              </p>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/60 border border-white/10">
                <code className="font-cinema-mono text-xs text-zinc-100 tracking-wider break-all">
                  {provisionedQr.secret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  title="Sao chép khóa"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Accounts List */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Users className="w-4 h-4 text-zinc-400" />
          <span>Danh sách tài khoản ({users.length})</span>
        </div>

        {loadingList ? (
          <div className="py-10 flex items-center justify-center text-zinc-400 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
          </div>
        ) : (
          <div className="divide-y divide-white/10 rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
            {users.map((u) => (
              <div
                key={u.id}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-cinema-mono text-sm font-medium text-white truncate">
                      {u.username}
                    </span>
                    <span className="text-xs text-zinc-400">·</span>
                    <span
                      className={`text-xs font-medium ${
                        u.role === 'admin' ? 'text-amber-300' : 'text-zinc-300'
                      }`}
                    >
                      {u.role === 'admin' ? 'Admin' : 'Editor'}
                    </span>
                  </div>
                </div>

                {u.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500 shrink-0">
                    <Shield className="w-3.5 h-3.5" /> Quản trị chính
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={deletingId === u.id}
                    onClick={() => void handleDeleteEditor(u.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {deletingId === u.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Thu hồi
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
