import React, { useState, useEffect } from 'react';
import { X, Trash2, Calendar, Clock, MapPin, AlignLeft, ExternalLink } from 'lucide-react';
import { CalendarEvent, EventColor } from '../types';

export const EVENT_COLORS: { id: EventColor; label: string; dot: string; pill: string; pillDark: string }[] = [
  {
    id: 'blue',
    label: '블루',
    dot: 'bg-[#1a73e8]',
    pill: 'bg-blue-50 text-blue-700 border-blue-200/80',
    pillDark: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    id: 'emerald',
    label: '그린',
    dot: 'bg-emerald-600',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    pillDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'amber',
    label: '앰버',
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/80',
    pillDark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    id: 'rose',
    label: '로즈',
    dot: 'bg-rose-500',
    pill: 'bg-rose-50 text-rose-700 border-rose-200/80',
    pillDark: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  {
    id: 'violet',
    label: '바이올렛',
    dot: 'bg-violet-600',
    pill: 'bg-violet-50 text-violet-700 border-violet-200/80',
    pillDark: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
  {
    id: 'slate',
    label: '그레이',
    dot: 'bg-zinc-500',
    pill: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    pillDark: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/50',
  },
];

interface EventModalProps {
  isOpen: boolean;
  initialDate: string;
  editingEvent: CalendarEvent | null;
  isGoogleConnected: boolean;
  isSaving: boolean;
  isDark: boolean;
  onClose: () => void;
  onSave: (data: Omit<CalendarEvent, 'id' | 'source'>, existing?: CalendarEvent) => Promise<void>;
  onDelete: (ev: CalendarEvent) => Promise<void>;
}

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  initialDate,
  editingEvent,
  isGoogleConnected,
  isSaving,
  isDark,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [allDay, setAllDay] = useState(false);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<EventColor>('blue');

  useEffect(() => {
    if (!isOpen) return;
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDate(editingEvent.date);
      setAllDay(editingEvent.allDay);
      setStartTime(editingEvent.startTime || '10:00');
      setEndTime(editingEvent.endTime || '11:00');
      setLocation(editingEvent.location || '');
      setDescription(editingEvent.description || '');
      setColor(editingEvent.color || 'blue');
    } else {
      setTitle('');
      setDate(initialDate);
      setAllDay(false);
      setStartTime('10:00');
      setEndTime('11:00');
      setLocation('');
      setDescription('');
      setColor('blue');
    }
  }, [isOpen, editingEvent, initialDate]);

  if (!isOpen) return null;

  const surface = isDark ? 'bg-[#181a1f] text-zinc-100 border-zinc-800' : 'bg-white text-zinc-900 border-zinc-200';
  const inputBg = isDark
    ? 'bg-[#21242b] border-zinc-700 text-zinc-100 placeholder:text-zinc-500'
    : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400';
  const muted = isDark ? 'text-zinc-400' : 'text-zinc-500';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave(
      {
        title: title.trim(),
        date,
        allDay,
        startTime,
        endTime,
        location: location.trim(),
        description: description.trim(),
        color,
        completed: editingEvent?.completed || false,
        googleEventId: editingEvent?.googleEventId,
      },
      editingEvent || undefined
    );
    onClose();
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
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight">
              {editingEvent ? '일정 수정' : '새 일정 추가'}
            </h3>
            {(editingEvent?.source === 'google' || (!editingEvent && isGoogleConnected)) && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-[#1a73e8]">
                Google 캘린더
              </span>
            )}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="일정 제목 입력"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/30 focus:border-[#1a73e8] ${inputBg}`}
            />
          </div>

          {/* Date & All-day */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`flex items-center gap-1.5 text-xs font-medium mb-1.5 ${muted}`}>
                <Calendar size={12} />
                <span>날짜</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
              />
            </div>

            <div className="flex flex-col justify-end">
              <label
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer select-none ${inputBg}`}
              >
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="accent-[#1a73e8] rounded"
                />
                <span>종일 일정</span>
              </label>
            </div>
          </div>

          {/* Time */}
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`flex items-center gap-1.5 text-xs font-medium mb-1.5 ${muted}`}>
                  <Clock size={12} />
                  <span>시작 시간</span>
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
                />
              </div>
              <div>
                <label className={`flex items-center gap-1.5 text-xs font-medium mb-1.5 ${muted}`}>
                  <Clock size={12} />
                  <span>종료 시간</span>
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
                />
              </div>
            </div>
          )}

          {/* Location */}
          <div>
            <label className={`flex items-center gap-1.5 text-xs font-medium mb-1.5 ${muted}`}>
              <MapPin size={12} />
              <span>장소 (선택)</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="회의실, 강의실 또는 온라인 링크"
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
            />
          </div>

          {/* Description */}
          <div>
            <label className={`flex items-center gap-1.5 text-xs font-medium mb-1.5 ${muted}`}>
              <AlignLeft size={12} />
              <span>메모 (선택)</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="일정과 관련된 세부 내용을 입력하세요"
              className={`w-full px-3 py-2 rounded-xl border text-xs resize-none focus:outline-none focus:border-[#1a73e8] ${inputBg}`}
            />
          </div>

          {/* Color Tag */}
          <div>
            <span className={`block text-xs font-medium mb-2 ${muted}`}>색상 태그</span>
            <div className="flex items-center gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  title={c.label}
                  className={`w-6 h-6 rounded-full ${c.dot} flex items-center justify-center transition-transform cursor-pointer ${
                    color === c.id ? 'ring-2 ring-offset-2 ring-[#1a73e8] scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {editingEvent?.htmlLink && (
            <a
              href={editingEvent.htmlLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#1a73e8] hover:underline font-medium"
            >
              <span>Google 캘린더에서 원본 보기</span>
              <ExternalLink size={12} />
            </a>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800">
            {editingEvent ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  await onDelete(editingEvent);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-600'
                }`}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSaving || !title.trim()}
                className="px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? '저장 중...' : editingEvent ? '변경 사항 저장' : '일정 추가'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
