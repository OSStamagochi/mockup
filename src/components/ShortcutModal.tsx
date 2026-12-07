import React, { useState, useEffect } from 'react';
import { X, Trash2, Globe } from 'lucide-react';
import { ShortcutItem } from '../types';

export function getFaviconUrl(url: string): string | null {
  try {
    const formatted = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const hostname = new URL(formatted).hostname;
    if (!hostname) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
  } catch {
    return null;
  }
}

interface ShortcutModalProps {
  isOpen: boolean;
  editingShortcut: ShortcutItem | null;
  isDark: boolean;
  onClose: () => void;
  onSave: (title: string, url: string, existingId?: string) => void;
  onDelete: (id: string) => void;
}

export const ShortcutModal: React.FC<ShortcutModalProps> = ({
  isOpen,
  editingShortcut,
  isDark,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingShortcut) {
      setTitle(editingShortcut.title);
      setUrl(editingShortcut.url);
    } else {
      setTitle('');
      setUrl('');
    }
  }, [isOpen, editingShortcut]);

  if (!isOpen) return null;

  const surface = isDark ? 'bg-[#181a1f] text-zinc-100 border-zinc-800' : 'bg-white text-zinc-900 border-zinc-200';
  const inputBg = isDark
    ? 'bg-[#21242b] border-zinc-700 text-zinc-100 placeholder:text-zinc-500'
    : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400';
  const muted = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const previewFavicon = url.trim() ? getFaviconUrl(url.trim()) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    const normalizedUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    onSave(title.trim(), normalizedUrl, editingShortcut?.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-sm rounded-2xl border shadow-2xl p-6 ${surface}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold tracking-tight">
            {editingShortcut ? '바로가기 수정' : '바로가기 추가'}
          </h3>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 pb-1">
            <div
              className={`w-11 h-11 rounded-full border flex items-center justify-center shrink-0 ${
                isDark ? 'bg-[#21242b] border-zinc-700' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              {previewFavicon ? (
                <img src={previewFavicon} alt="" className="w-6 h-6 rounded-sm object-contain" />
              ) : (
                <Globe size={18} className={muted} />
              )}
            </div>
            <div className={`text-xs leading-relaxed ${muted}`}>
              URL을 입력하면 Google Chrome처럼 사이트 아이콘이 자동으로 표시됩니다.
            </div>
          </div>

          <div>
            <label className={`block text-xs font-medium mb-1.5 ${muted}`}>이름</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: GitHub, Notion, 학교 포털"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
            />
          </div>

          <div>
            <label className={`block text-xs font-medium mb-1.5 ${muted}`}>URL</label>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-zinc-800">
            {editingShortcut ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingShortcut.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                <span>삭제</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  isDark ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-600'
                }`}
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-semibold cursor-pointer"
              >
                완료
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
