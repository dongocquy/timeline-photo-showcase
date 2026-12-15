import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { api, type PublicUser, type SetupInitResponse } from '../services/api';

interface AdminAuthGateProps {
  configured: boolean;
  hasMultipleUsers: boolean;
  onAuthenticated: (token: string, user: PublicUser) => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  configured,
  hasMultipleUsers,
  onAuthenticated,
}) => {
  const [setupData, setSetupData] = useState<SetupInitResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [usernameInput, setUsernameInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const didAutoInitRef = useRef(false);

  const loadNewSetupSecret = async () => {
    setInitializing(true);
    setError('');
    try {
      const data = await api.initAuthenticatorSetup('admin');
      setSetupData(data);
      const qr = await QRCode.toDataURL(data.otpauthUri, {
        width: 220,
        margin: 2,
        color: {
          dark: '#09090b',
          light: '#ffffff',
        },
      });
      setQrDataUrl(qr);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo mã cài đặt Authenticator.'
      );
    } finally {
      setInitializing(false);
    }
  };

  useEffect(() => {
    if (!configured && !setupData && !didAutoInitRef.current) {
      didAutoInitRef.current = true;
      void loadNewSetupSecret();
    }
  }, [configured, setupData]);

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số từ ứng dụng Authenticator.');
      return;
    }

    if (configured && hasMultipleUsers && !usernameInput.trim()) {
      setError('Vui lòng nhập tên đăng nhập (ví dụ: admin hoặc tên editor).');
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (!configured) {
        if (!setupData) {
          setError('Phiên cài đặt chưa sẵn sàng. Hãy tải lại mã QR.');
          return;
        }
        const res = await api.verifyAuthenticatorSetup(
          setupData.setupToken,
          cleaned
        );
        setSetupData(null);
        setQrDataUrl('');
        onAuthenticated(res.token, res.user);
      } else {
        const res = await api.loginWithOtp(cleaned, usernameInput);
        onAuthenticated(res.token, res.user);
      }
      setOtpCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực OTP thất bại.');
    } finally {
      setLoading(false);
    }
  };

  // Mode 1: First-run Admin Authenticator TOTP Setup
  if (!configured) {
    return (
      <div className="max-w-md mx-auto py-4 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto text-white">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-white">
            Cài đặt quản trị viên (Admin)
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Hệ thống chưa thiết lập bảo mật. Hãy quét mã QR dưới đây bằng{' '}
            <span className="text-zinc-200">
              Google Authenticator, Apple Passwords hoặc Authy
            </span>{' '}
            (tài khoản <code className="text-white">admin</code>), rồi nhập mã 6
            số để kích hoạt.
          </p>
        </div>

        {/* Local QR Code Container */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 flex flex-col items-center gap-4">
          {initializing ? (
            <div className="w-[200px] h-[200px] rounded-2xl bg-white/5 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
            </div>
          ) : qrDataUrl ? (
            <div className="p-3 rounded-2xl bg-white shadow-xl">
              <img
                src={qrDataUrl}
                alt="Mã QR cài đặt Authenticator Admin"
                className="w-[188px] h-[188px] block"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={loadNewSetupSecret}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Tạo lại mã QR
            </button>
          )}

          {setupData?.secret && (
            <div className="w-full space-y-1.5">
              <p className="text-[11px] text-zinc-400 text-center">
                Hoặc nhập thủ công khóa bí mật:
              </p>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/50 border border-white/10">
                <code className="font-cinema-mono text-xs text-zinc-100 tracking-wider break-all">
                  {setupData.secret}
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
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Nhập mã OTP 6 số để kích hoạt
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otpCode}
              onChange={(e) =>
                setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-center font-cinema-mono text-xl tracking-[0.45em] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/50 transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || otpCode.length !== 6 || !setupData}
            className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Kích hoạt & Mở Quản Trị
          </button>
        </form>
      </div>
    );
  }

  // Mode 2: Existing Authenticator configured -> OTP Login (single-field for solo admin, username + OTP when editors exist)
  return (
    <div className="max-w-sm mx-auto py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto text-white">
          <KeyRound className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-semibold text-white">Đăng nhập quản trị</h3>
        <p className="text-xs text-zinc-400 leading-relaxed">
          {hasMultipleUsers
            ? 'Nhập tên tài khoản (Admin hoặc Editor) và mã OTP 6 số từ ứng dụng Authenticator.'
            : 'Mở ứng dụng Authenticator và nhập mã OTP 6 số để tải lên hoặc chỉnh sửa ảnh.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {hasMultipleUsers && (
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Tên đăng nhập
            </label>
            <input
              type="text"
              autoComplete="username"
              autoFocus
              placeholder="admin hoặc tên editor..."
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/50 transition-colors"
            />
          </div>
        )}

        <div>
          {hasMultipleUsers && (
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Mã OTP 6 số
            </label>
          )}
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus={!hasMultipleUsers}
            maxLength={6}
            placeholder="000000"
            value={otpCode}
            onChange={(e) =>
              setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            className="w-full px-4 py-3.5 rounded-xl bg-black/60 border border-white/15 text-center font-cinema-mono text-2xl tracking-[0.45em] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/50 transition-colors"
          />
        </div>

        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5 text-center">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || otpCode.length !== 6}
          className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          Đăng nhập bằng OTP
        </button>
      </form>
    </div>
  );
};
