import React, { useState } from 'react';
import { X, CheckCircle2, ExternalLink, LogOut, RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import { GoogleUser } from '../types';
import { getGoogleClientId, hasEnvClientId, saveGoogleClientId } from '../services/googleCalendar';

interface GoogleConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: GoogleUser | null;
  isSyncing: boolean;
  errorMsg: string | null;
  onLogin: (clientId: string) => Promise<void>;
  onLogout: () => void;
  onSyncNow: () => Promise<void>;
  isDark: boolean;
}

export const GoogleConnectModal: React.FC<GoogleConnectModalProps> = ({
  isOpen,
  onClose,
  user,
  isSyncing,
  errorMsg,
  onLogin,
  onLogout,
  onSyncNow,
  isDark,
}) => {
  const envConfigured = hasEnvClientId();
  const [clientId, setClientId] = useState<string>(() => getGoogleClientId());
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const surface = isDark ? 'bg-[#181a1f] text-zinc-100 border-zinc-800' : 'bg-white text-zinc-900 border-zinc-200';
  const subSurface = isDark ? 'bg-[#21242b] border-zinc-700/70' : 'bg-zinc-50 border-zinc-200';
  const muted = isDark ? 'text-zinc-400' : 'text-zinc-500';

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = clientId.trim();
    if (!targetId) return;
    if (!envConfigured) {
      saveGoogleClientId(targetId);
    }
    setSubmitting(true);
    try {
      await onLogin(targetId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl border shadow-2xl p-6 ${surface}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold tracking-tight">Google 캘린더 연동</h3>
            <p className={`text-xs mt-1 ${muted}`}>
              Google 계정으로 로그인하면 일정을 양방향으로 조회, 추가, 수정, 삭제할 수 있습니다.
            </p>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className={`p-4 rounded-xl border flex items-center gap-3.5 ${subSurface}`}>
              {user.picture ? (
                <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold truncate">{user.name}</span>
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                </div>
                <div className={`text-xs truncate ${muted}`}>{user.email}</div>
              </div>
            </div>

            <div className={`text-xs leading-relaxed p-3.5 rounded-xl border ${subSurface} ${muted}`}>
              연동된 상태에서 일정을 추가·수정·삭제하면 기본 Google 캘린더(primary)에 즉시 반영됩니다.
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onSyncNow}
                disabled={isSyncing}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                <span>{isSyncing ? '동기화 중...' : '지금 동기화'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'border-zinc-700 hover:bg-zinc-800 text-zinc-300'
                    : 'border-zinc-200 hover:bg-zinc-100 text-zinc-700'
                }`}
              >
                <LogOut size={14} />
                <span>연동 해제</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConnect} className="space-y-4">
            {!envConfigured && (
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Google OAuth 2.0 Client ID
                </label>
                <input
                  type="text"
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/30 focus:border-[#1a73e8] ${subSurface}`}
                />
                <p className={`text-[11px] mt-1.5 leading-relaxed ${muted}`}>
                  보안을 위해 프로젝트 코드에 API 키나 시크릿을 포함하지 않습니다. Google Cloud Console에서 발급한 웹 OAuth Client ID를 입력하거나 <code className="font-mono">.env</code>의 <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code>에 설정해 주세요.
                </p>
              </div>
            )}

            <div className={`p-3.5 rounded-xl border text-[11px] space-y-1.5 leading-relaxed ${subSurface} ${muted}`}>
              <div className="font-semibold flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
                <ShieldCheck size={13} className="text-[#1a73e8]" />
                <span>Google Cloud 설정 안내</span>
              </div>
              <ol className="list-decimal list-inside space-y-1">
                <li>Google Cloud Console에서 Google Calendar API 활성화</li>
                <li>사용자 인증 정보 → OAuth 2.0 클라이언트 ID (웹 애플리케이션) 생성</li>
                <li>
                  승인된 JavaScript 원본에{' '}
                  <code className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                    {window.location.origin}
                  </code>{' '}
                  추가
                </li>
              </ol>
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1a73e8] hover:underline font-medium pt-1"
              >
                <span>Google Cloud Console 열기</span>
                <ExternalLink size={11} />
              </a>
            </div>

            <button
              type="submit"
              disabled={submitting || !clientId.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{submitting ? '로그인 창을 여는 중...' : 'Google 계정으로 로그인'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
