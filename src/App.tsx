import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  List,
  Pencil,
  Trash2,
  MoreVertical,
  Globe,
  Moon,
  Sun,
  Utensils,
  Gamepad2,
  Sparkles,
  Heart,
  Palette,
  Award,
  Footprints,
  Home,
  RefreshCw,
  Check,
  Clock,
  MapPin,
  Volume2,
  VolumeX,
  StickyNote,
  CalendarCheck2,
  Filter,
} from 'lucide-react';
import { CalendarEvent, GoogleUser, PetData, PetForm, PetStage, RoomDecorItem, SearchEngineId, ShortcutItem } from './types';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  fetchGoogleUserInfo,
  listGoogleCalendarEvents,
  requestGoogleAccessToken,
  revokeGoogleAccessToken,
  updateGoogleCalendarEvent,
} from './services/googleCalendar';
import {
  AFFINITY_STAGES,
  PET_FORMS,
  PixelPet,
  getAffinityInfo,
  getStageFromAffinity,
  playPetSound,
} from './components/PixelPet';
import { GoogleConnectModal } from './components/GoogleConnectModal';
import { EVENT_COLORS, EventModal } from './components/EventModal';
import { ShortcutModal, getFaviconUrl } from './components/ShortcutModal';
import { PetModals, ROOM_DECOR_CATALOG, ROOM_PALETTES, renderDecorIcon } from './components/PetModals';

// --- CONSTANTS & HELPERS ---
function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const TODAY_DATE = new Date();
const TODAY_KEY = formatDateKey(TODAY_DATE);

function offsetDateKey(daysOffset: number): string {
  const d = new Date(TODAY_DATE.getFullYear(), TODAY_DATE.getMonth(), TODAY_DATE.getDate() + daysOffset);
  return formatDateKey(d);
}

const SEARCH_ENGINES: Record<
  SearchEngineId,
  { name: string; placeholder: string; url: string; short: string }
> = {
  google: {
    name: 'Google',
    short: 'G',
    placeholder: 'Google에서 검색 또는 URL 입력',
    url: 'https://www.google.com/search?q=',
  },
  naver: {
    name: 'Naver',
    short: 'N',
    placeholder: '네이버에서 검색어 입력',
    url: 'https://search.naver.com/search.naver?query=',
  },
  youtube: {
    name: 'YouTube',
    short: 'YT',
    placeholder: 'YouTube 동영상 검색',
    url: 'https://www.youtube.com/results?search_query=',
  },
  github: {
    name: 'GitHub',
    short: 'GH',
    placeholder: 'GitHub 저장소 및 코드 검색',
    url: 'https://github.com/search?q=',
  },
};

const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  { id: 'sc_1', title: 'Google', url: 'https://www.google.com' },
  { id: 'sc_2', title: 'GitHub', url: 'https://github.com/OSStamagochi/mockup' },
  { id: 'sc_3', title: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'sc_4', title: 'Google Calendar', url: 'https://calendar.google.com' },
  { id: 'sc_5', title: 'Notion', url: 'https://www.notion.so' },
  { id: 'sc_6', title: 'Naver', url: 'https://www.naver.com' },
  { id: 'sc_7', title: 'LMS 포털', url: 'https://hisnet.handong.edu' },
];

const DEFAULT_LOCAL_EVENTS: CalendarEvent[] = [
  {
    id: 'ev_1',
    title: 'OSS 팀 프로젝트 중간 점검 회의',
    date: TODAY_KEY,
    allDay: false,
    startTime: '14:00',
    endTime: '15:30',
    location: '공학관 302호',
    description: 'Google 캘린더 API 연동 및 일정 CRUD 시연 시나리오 검토',
    color: 'blue',
    completed: false,
    source: 'local',
  },
  {
    id: 'ev_2',
    title: 'UI 리팩토링 및 PR 코드 리뷰',
    date: TODAY_KEY,
    allDay: false,
    startTime: '17:00',
    endTime: '18:00',
    location: '온라인 (GitHub)',
    description: '불필요한 API 키 설정 제거 및 접근성 점검',
    color: 'emerald',
    completed: false,
    source: 'local',
  },
  {
    id: 'ev_3',
    title: '최종 발표 자료 초안 마감',
    date: offsetDateKey(2),
    allDay: true,
    startTime: '09:00',
    endTime: '10:00',
    location: '',
    description: '프로젝트 선정 배경, 개선점 및 실제 동작 데모 캡처 포함',
    color: 'amber',
    completed: false,
    source: 'local',
  },
  {
    id: 'ev_4',
    title: '오픈소스 최종 발표',
    date: offsetDateKey(5),
    allDay: false,
    startTime: '10:30',
    endTime: '12:00',
    location: '대강의실',
    description: '팀별 라이브 데모 및 질의응답',
    color: 'violet',
    completed: false,
    source: 'local',
  },
];

const DEFAULT_PET: PetData = {
  name: '타마',
  form: 'mochi',
  fullness: 86,
  energy: 88,
  cleanliness: 92,
  affinity: 48,
  stage: 'baby',
  state: 'idle',
  lastUpdated: Date.now(),
  statusNote: '오늘 일정을 함께 정리해 보세요.',
};

const DECOR_POSITIONS: Record<string, string> = {
  plant: 'bottom-2 left-3',
  lamp: 'bottom-2 right-3',
  frame: 'top-2.5 left-3.5',
  clock: 'top-2.5 right-3.5',
  books: 'bottom-2 left-11',
  rug: 'bottom-1.5 left-1/2 -translate-x-1/2',
};

const ROAM_SPOTS = [
  { x: 22, y: 24, note: '자주 찾는 사이트를 살펴보는 중입니다.' },
  { x: 48, y: 42, note: '이번 달 일정이 깔끔하게 정리되어 있네요.' },
  { x: 64, y: 66, note: '잠시 화면을 산책하고 있습니다.' },
  { x: 28, y: 70, note: '클릭하거나 드래그해서 위치를 옮길 수 있습니다.' },
];

export default function App() {
  // --- THEME & AUDIO ---
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('tamadesk_dark') === 'true');
  const [isMuted, setIsMuted] = useState<boolean>(() => localStorage.getItem('tamadesk_muted') === 'true');

  // --- SEARCH & CHROME-STYLE SHORTCUTS (Full CRUD) ---
  const [searchEngine, setSearchEngine] = useState<SearchEngineId>(
    () => (localStorage.getItem('tamadesk_engine') as SearchEngineId) || 'google'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_shortcuts_v4');
      return saved ? JSON.parse(saved) : DEFAULT_SHORTCUTS;
    } catch {
      return DEFAULT_SHORTCUTS;
    }
  });
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState<ShortcutItem | null>(null);
  const [failedFavicons, setFailedFavicons] = useState<Record<string, boolean>>({});

  // --- CALENDAR & SCHEDULE CRUD STATE ---
  const [viewYear, setViewYear] = useState(TODAY_DATE.getFullYear());
  const [viewMonth, setViewMonth] = useState(TODAY_DATE.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(TODAY_KEY);
  const [calendarView, setCalendarView] = useState<'month' | 'list'>('month');
  const [eventSearch, setEventSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'local' | 'google'>('all');

  const [localEvents, setLocalEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_events_v4');
      return saved ? JSON.parse(saved) : DEFAULT_LOCAL_EVENTS;
    } catch {
      return DEFAULT_LOCAL_EVENTS;
    }
  });
  const [googleEvents, setGoogleEvents] = useState<CalendarEvent[]>([]);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [isSavingEvent, setIsSavingEvent] = useState(false);

  // Quick inline add on selected date
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('10:00');

  // Right panel tab: Agenda vs Memo
  const [sideTab, setSideTab] = useState<'agenda' | 'memo'>('agenda');
  const [memoText, setMemoText] = useState<string>(
    () =>
      localStorage.getItem('tamadesk_memo_v4') ||
      '• 발표 전 Google Calendar API OAuth 테스트 확인\n• 일정 추가/수정/삭제 CRUD 시연 순서 점검\n• 다마고치 친밀도 상승 및 진화 도감 확인'
  );

  // --- GOOGLE OAUTH & CALENDAR SYNC STATE ---
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  // --- IMMORTAL AFFINITY TAMAGOTCHI STATE ---
  const [pet, setPet] = useState<PetData>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_pet_v4');
      if (saved) {
        const parsed: PetData = JSON.parse(saved);
        // Very gentle offline decay with floor at 20% — NEVER dies!
        const elapsedMins = Math.max(0, Math.floor((Date.now() - (parsed.lastUpdated || Date.now())) / 60000));
        const gentleDrop = Math.min(25, Math.floor(elapsedMins / 30));
        return {
          ...parsed,
          form: parsed.form || 'mochi',
          fullness: Math.max(20, parsed.fullness - gentleDrop),
          energy: Math.max(20, parsed.energy - Math.floor(gentleDrop / 2)),
          stage: getStageFromAffinity(parsed.affinity),
          state: parsed.state === 'sleeping' ? 'sleeping' : 'idle',
          lastUpdated: Date.now(),
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PET;
  });

  const [points, setPoints] = useState<number>(() => {
    const saved = localStorage.getItem('tamadesk_points_v4');
    return saved ? Number(saved) : 120;
  });
  const [attendedDates, setAttendedDates] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_attendance_v4');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [ownedDecor, setOwnedDecor] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_decor_owned_v4');
      return saved ? JSON.parse(saved) : ['plant', 'lamp'];
    } catch {
      return ['plant', 'lamp'];
    }
  });
  const [equippedDecor, setEquippedDecor] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('tamadesk_decor_eq_v4');
      return saved ? JSON.parse(saved) : ['plant', 'lamp'];
    } catch {
      return ['plant', 'lamp'];
    }
  });
  const [roomPalette, setRoomPalette] = useState<string>(
    () => localStorage.getItem('tamadesk_room_palette_v4') || 'sage'
  );
  const [petModal, setPetModal] = useState<'minigame' | 'room' | 'evolution' | null>(null);

  // Free-roaming toggle (starts docked in room for clean workspace; 1 click to roam freely!)
  const [isRoaming, setIsRoaming] = useState(false);
  const [roamPos, setRoamPos] = useState({ x: 52, y: 48 });
  const [facingLeft, setFacingLeft] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // --- PERSISTENCE ---
  useEffect(() => localStorage.setItem('tamadesk_dark', String(isDark)), [isDark]);
  useEffect(() => localStorage.setItem('tamadesk_muted', String(isMuted)), [isMuted]);
  useEffect(() => localStorage.setItem('tamadesk_engine', searchEngine), [searchEngine]);
  useEffect(() => localStorage.setItem('tamadesk_shortcuts_v4', JSON.stringify(shortcuts)), [shortcuts]);
  useEffect(() => localStorage.setItem('tamadesk_events_v4', JSON.stringify(localEvents)), [localEvents]);
  useEffect(() => localStorage.setItem('tamadesk_memo_v4', memoText), [memoText]);
  useEffect(() => localStorage.setItem('tamadesk_pet_v4', JSON.stringify(pet)), [pet]);
  useEffect(() => localStorage.setItem('tamadesk_points_v4', String(points)), [points]);
  useEffect(() => localStorage.setItem('tamadesk_attendance_v4', JSON.stringify(attendedDates)), [attendedDates]);
  useEffect(() => localStorage.setItem('tamadesk_decor_owned_v4', JSON.stringify(ownedDecor)), [ownedDecor]);
  useEffect(() => localStorage.setItem('tamadesk_decor_eq_v4', JSON.stringify(equippedDecor)), [equippedDecor]);
  useEffect(() => localStorage.setItem('tamadesk_room_palette_v4', roomPalette), [roomPalette]);

  // --- IMMORTAL PET GENTLE LOOP (Floors at 15%, NEVER dies) ---
  useEffect(() => {
    const timer = setInterval(() => {
      setPet((prev) => {
        const nextFullness =
          prev.state === 'sleeping'
            ? Math.max(15, prev.fullness - 0.3)
            : Math.max(15, prev.fullness - 0.8);
        const nextEnergy =
          prev.state === 'sleeping'
            ? Math.min(100, prev.energy + 3)
            : Math.max(15, prev.energy - 0.5);
        const nextCleanliness = Math.max(20, prev.cleanliness - 0.3);

        let statusNote = prev.statusNote;
        if (nextFullness <= 25 && prev.state !== 'sleeping') {
          statusNote = '조금 출출해 보입니다. 가볍게 간식을 챙겨주세요.';
        } else if (nextEnergy <= 25 && prev.state !== 'sleeping') {
          statusNote = '피곤해 보입니다. 잠시 휴식을 취하게 해주세요.';
        }

        return {
          ...prev,
          fullness: nextFullness,
          energy: nextEnergy,
          cleanliness: nextCleanliness,
          lastUpdated: Date.now(),
          statusNote,
        };
      });
    }, 30000); // Very slow 30-second interval
    return () => clearInterval(timer);
  }, []);

  // --- FREE-ROAMING MOVEMENT LOOP ---
  useEffect(() => {
    if (!isRoaming || pet.state === 'sleeping') return;
    const timer = setInterval(() => {
      const spot = ROAM_SPOTS[Math.floor(Math.random() * ROAM_SPOTS.length)];
      const nextX = Math.max(10, Math.min(88, spot.x + (Math.random() - 0.5) * 14));
      const nextY = Math.max(16, Math.min(82, spot.y + (Math.random() - 0.5) * 12));
      setFacingLeft(nextX < roamPos.x);
      setRoamPos({ x: nextX, y: nextY });
    }, 5000);
    return () => clearInterval(timer);
  }, [isRoaming, pet.state, roamPos.x]);

  // --- GOOGLE CALENDAR SYNC ---
  const syncGoogleEvents = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || googleAccessToken;
      if (!token) return;
      setIsSyncingGoogle(true);
      setGoogleError(null);
      try {
        const fetched = await listGoogleCalendarEvents(token, viewYear, viewMonth);
        setGoogleEvents(fetched);
      } catch (err: any) {
        if (err?.message === 'AUTH_EXPIRED') {
          setGoogleAccessToken(null);
          setGoogleUser(null);
          setGoogleEvents([]);
          setGoogleError('Google 로그인 세션이 만료되었습니다. 다시 로그인해 주세요.');
          setGoogleModalOpen(true);
        } else {
          setGoogleError(err?.message || '동기화 중 오류가 발생했습니다.');
        }
      } finally {
        setIsSyncingGoogle(false);
      }
    },
    [googleAccessToken, viewYear, viewMonth]
  );

  // Re-fetch Google events when changing month while signed in
  useEffect(() => {
    if (googleAccessToken) {
      syncGoogleEvents();
    }
  }, [viewYear, viewMonth, googleAccessToken, syncGoogleEvents]);

  const handleGoogleLogin = async (clientId: string) => {
    setGoogleError(null);
    try {
      const { accessToken } = await requestGoogleAccessToken(clientId);
      const userInfo = await fetchGoogleUserInfo(accessToken);
      setGoogleAccessToken(accessToken);
      setGoogleUser(userInfo);
      await syncGoogleEvents(accessToken);
      setGoogleModalOpen(false);
      showToast(`${userInfo.name} 계정으로 Google 캘린더가 연동되었습니다.`);
      addPetBond(10, 15, 'Google 캘린더를 연동해 친밀도가 올랐습니다.');
    } catch (err: any) {
      setGoogleError(err?.message || 'Google 로그인에 실패했습니다.');
    }
  };

  const handleGoogleLogout = () => {
    if (googleAccessToken) {
      revokeGoogleAccessToken(googleAccessToken);
    }
    setGoogleAccessToken(null);
    setGoogleUser(null);
    setGoogleEvents([]);
    showToast('Google 캘린더 연동이 해제되었습니다.');
  };

  // --- PET AFFINITY & CARE ACTIONS ---
  const addPetBond = useCallback(
    (affinityDelta: number, pointsDelta: number, note: string, stateOverride?: PetData['state']) => {
      setPoints((p) => p + pointsDelta);
      setPet((prev) => {
        const nextAffinity = prev.affinity + affinityDelta;
        const nextStage = getStageFromAffinity(nextAffinity);
        const evolved = nextStage !== prev.stage;
        if (evolved) {
          playPetSound('bond', isMuted);
          const stageLabel = AFFINITY_STAGES.find((s) => s.stage === nextStage)?.label || nextStage;
          showToast(`친밀도가 쌓여 타마가 '${stageLabel}' 단계로 성장했습니다.`);
        }
        return {
          ...prev,
          affinity: nextAffinity,
          stage: nextStage,
          state: stateOverride || prev.state,
          statusNote: evolved ? `친밀도가 깊어져 다음 단계로 성장했습니다.` : note,
          lastUpdated: Date.now(),
        };
      });
    },
    [isMuted, showToast]
  );

  const handleFeed = () => {
    if (pet.state === 'sleeping') {
      showToast('휴식 중입니다. 먼저 깨워주세요.');
      return;
    }
    playPetSound('feed', isMuted);
    setPet((prev) => {
      const nextAffinity = prev.affinity + 4;
      return {
        ...prev,
        fullness: Math.min(100, prev.fullness + 22),
        affinity: nextAffinity,
        stage: getStageFromAffinity(nextAffinity),
        state: 'eating',
        statusNote: '맛있게 간식을 먹고 친밀도가 올랐습니다.',
        lastUpdated: Date.now(),
      };
    });
    setTimeout(() => {
      setPet((prev) => (prev.state === 'eating' ? { ...prev, state: 'idle' } : prev));
    }, 1500);
  };

  const handlePetClean = () => {
    playPetSound('tap', isMuted);
    setPet((prev) => {
      const nextAffinity = prev.affinity + 5;
      return {
        ...prev,
        cleanliness: 100,
        affinity: nextAffinity,
        stage: getStageFromAffinity(nextAffinity),
        state: 'happy',
        statusNote: '쓰다듬고 주변을 정돈해 기분이 좋아졌습니다.',
        lastUpdated: Date.now(),
      };
    });
    setTimeout(() => {
      setPet((prev) => (prev.state === 'happy' ? { ...prev, state: 'idle' } : prev));
    }, 1500);
  };

  const handleToggleSleep = () => {
    setPet((prev) => {
      const nextSleeping = prev.state !== 'sleeping';
      playPetSound(nextSleeping ? 'sleep' : 'tap', isMuted);
      return {
        ...prev,
        state: nextSleeping ? 'sleeping' : 'idle',
        energy: nextSleeping ? prev.energy : Math.min(100, prev.energy + 10),
        statusNote: nextSleeping ? '쿠션 위에서 편안하게 잠들었습니다.' : '충분히 쉬고 상쾌하게 깨어났습니다.',
      };
    });
  };

  const handleOpenPlay = () => {
    if (pet.state === 'sleeping') {
      showToast('수면 중입니다. 먼저 깨운 뒤 놀아주세요.');
      return;
    }
    playPetSound('bond', isMuted);
    setPet((prev) => ({
      ...prev,
      state: 'playing',
      statusNote: '신나게 미니게임을 즐길 준비가 되었습니다.',
    }));
    setPetModal('minigame');
    setTimeout(() => {
      setPet((prev) => (prev.state === 'playing' ? { ...prev, state: 'idle' } : prev));
    }, 2600);
  };

  const handleSelectForm = (form: PetForm) => {
    playPetSound('tap', isMuted);
    const info = PET_FORMS.find((f) => f.id === form);
    setPet((prev) => ({
      ...prev,
      form,
      name: info?.name || prev.name,
      statusNote: `'${info?.name || form}' 형태로 변경되었습니다.`,
    }));
  };

  const handleDailyCheckIn = () => {
    if (attendedDates.includes(TODAY_KEY)) return;
    playPetSound('bond', isMuted);
    setAttendedDates((prev) => [...prev, TODAY_KEY]);
    addPetBond(12, 30, '오늘 출석을 완료해 친밀도가 크게 올랐습니다.');
    showToast('출석 체크 완료 · 친밀도 +12, 포인트 +30');
  };

  // --- COMBINED EVENTS & CRUD HANDLERS ---
  const allEvents = useMemo(() => {
    const merged = [...googleEvents, ...localEvents];
    return merged.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  }, [googleEvents, localEvents]);

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (sourceFilter !== 'all' && ev.source !== sourceFilter) return false;
      if (eventSearch.trim()) {
        const q = eventSearch.trim().toLowerCase();
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.location || '').toLowerCase().includes(q) ||
          (ev.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allEvents, sourceFilter, eventSearch]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of filteredEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [filteredEvents]);

  const selectedDayEvents = eventsByDate[selectedDate] || [];

  const handleSaveEvent = async (data: Omit<CalendarEvent, 'id' | 'source'>, existing?: CalendarEvent) => {
    setIsSavingEvent(true);
    try {
      // UPDATE existing event
      if (existing) {
        if (existing.source === 'google' && existing.googleEventId && googleAccessToken) {
          const updated = await updateGoogleCalendarEvent(googleAccessToken, existing.googleEventId, data);
          setGoogleEvents((prev) => prev.map((e) => (e.id === existing.id ? updated : e)));
          showToast('Google 캘린더 일정이 수정되었습니다.');
        } else {
          setLocalEvents((prev) => prev.map((e) => (e.id === existing.id ? { ...e, ...data } : e)));
          showToast('일정이 수정되었습니다.');
        }
        playPetSound('tap', isMuted);
        return;
      }

      // CREATE new event
      if (googleAccessToken) {
        const created = await createGoogleCalendarEvent(googleAccessToken, data);
        setGoogleEvents((prev) => [...prev, created]);
        showToast('Google 캘린더에 새 일정이 추가되었습니다.');
      } else {
        const newLocal: CalendarEvent = {
          ...data,
          id: `local_${Date.now()}`,
          source: 'local',
        };
        setLocalEvents((prev) => [...prev, newLocal]);
        showToast('새 일정이 추가되었습니다.');
      }
      playPetSound('complete', isMuted);
      addPetBond(6, 10, '새 일정을 등록해 친밀도가 올랐습니다.');
    } catch (err: any) {
      if (err?.message === 'AUTH_EXPIRED') {
        handleGoogleLogout();
        setGoogleError('Google 로그인 세션이 만료되어 다시 로그인이 필요합니다.');
        setGoogleModalOpen(true);
      } else {
        showToast(err?.message || '일정 저장 중 오류가 발생했습니다.');
      }
    } finally {
      setIsSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (ev: CalendarEvent) => {
    setIsSavingEvent(true);
    try {
      if (ev.source === 'google' && ev.googleEventId && googleAccessToken) {
        await deleteGoogleCalendarEvent(googleAccessToken, ev.googleEventId);
        setGoogleEvents((prev) => prev.filter((e) => e.id !== ev.id));
        showToast('Google 캘린더 일정이 삭제되었습니다.');
      } else {
        setLocalEvents((prev) => prev.filter((e) => e.id !== ev.id));
        showToast('일정이 삭제되었습니다.');
      }
      playPetSound('tap', isMuted);
    } catch (err: any) {
      showToast(err?.message || '일정 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsSavingEvent(false);
    }
  };

  const handleToggleEventCompleted = (ev: CalendarEvent) => {
    if (ev.source !== 'local') return;
    const nextDone = !ev.completed;
    setLocalEvents((prev) => prev.map((e) => (e.id === ev.id ? { ...e, completed: nextDone } : e)));
    if (nextDone) {
      playPetSound('complete', isMuted);
      addPetBond(8, 15, '일정을 완료해 친밀도와 포인트를 얻었습니다.');
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const [h, m] = quickTime.split(':').map(Number);
    const endH = String(Math.min(23, (h || 10) + 1)).padStart(2, '0');
    const endTime = `${endH}:${String(m || 0).padStart(2, '0')}`;
    await handleSaveEvent({
      title: quickTitle.trim(),
      date: selectedDate,
      allDay: false,
      startTime: quickTime,
      endTime,
      location: '',
      description: '',
      color: 'blue',
      completed: false,
    });
    setQuickTitle('');
  };

  // --- SHORTCUT CRUD ---
  const handleSaveShortcut = (title: string, url: string, existingId?: string) => {
    playPetSound('tap', isMuted);
    if (existingId) {
      setShortcuts((prev) => prev.map((s) => (s.id === existingId ? { ...s, title, url } : s)));
      showToast('바로가기가 수정되었습니다.');
    } else {
      setShortcuts((prev) => [...prev, { id: `sc_${Date.now()}`, title, url }]);
      showToast('새 바로가기가 추가되었습니다.');
    }
  };

  const handleDeleteShortcut = (id: string) => {
    playPetSound('tap', isMuted);
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
    showToast('바로가기가 삭제되었습니다.');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    playPetSound('tap', isMuted);
    // If looks like a URL, open directly
    if (/^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i.test(q) && !q.includes(' ')) {
      const target = /^https?:\/\//i.test(q) ? q : `https://${q}`;
      window.open(target, '_blank', 'noopener,noreferrer');
    } else {
      window.open(SEARCH_ENGINES[searchEngine].url + encodeURIComponent(q), '_blank', 'noopener,noreferrer');
    }
    addPetBond(2, 0, `${SEARCH_ENGINES[searchEngine].name}에서 정보를 찾았습니다.`);
    setSearchQuery('');
  };

  // --- ROOM DECOR HANDLER ---
  const handleToggleOrBuyDecor = (item: RoomDecorItem) => {
    if (ownedDecor.includes(item.id)) {
      playPetSound('tap', isMuted);
      setEquippedDecor((prev) =>
        prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
      );
      return;
    }
    if (points < item.price) {
      showToast('포인트가 부족합니다. 일정을 관리하거나 미니게임으로 모아보세요.');
      return;
    }
    playPetSound('bond', isMuted);
    setPoints((p) => p - item.price);
    setOwnedDecor((prev) => [...prev, item.id]);
    setEquippedDecor((prev) => [...prev, item.id]);
    showToast(`'${item.name}' 아이템을 구매하여 방에 배치했습니다.`);
  };

  // --- CALENDAR MONTH GRID BUILDER ---
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay(); // 0 = Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { dateKey: string; day: number; isCurrentMonth: boolean }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ dateKey: formatDateKey(d), day: d.getDate(), isCurrentMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ dateKey: formatDateKey(d), day, isCurrentMonth: true });
    }
    const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(viewYear, viewMonth + 1, i);
      cells.push({ dateKey: formatDateKey(d), day: d.getDate(), isCurrentMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(TODAY_DATE.getFullYear());
    setViewMonth(TODAY_DATE.getMonth());
    setSelectedDate(TODAY_KEY);
  };

  const affinityInfo = getAffinityInfo(pet.affinity);
  const currentRoomTheme = ROOM_PALETTES.find((p) => p.id === roomPalette) || ROOM_PALETTES[0];
  const checkedInToday = attendedDates.includes(TODAY_KEY);

  // Surface tokens
  const pageBg = isDark ? 'bg-[#101216] text-zinc-100' : 'bg-[#f8f9fa] text-zinc-900';
  const cardBg = isDark
    ? 'bg-[#16191f] border-zinc-800/90 text-zinc-100'
    : 'bg-white border-zinc-200/90 text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
  const subBg = isDark ? 'bg-[#1e2129]' : 'bg-zinc-100/80';
  const muted = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const borderCol = isDark ? 'border-zinc-800' : 'border-zinc-200';

  return (
    <div className={`min-h-screen w-full transition-colors duration-200 ${pageBg}`}>
      {/* =====================================================================
          FREE-ROAMING PET OVERLAY (Only active when user toggles Free-Roam)
         ===================================================================== */}
      <AnimatePresence>
        {isRoaming && (
          <motion.div
            drag
            dragMomentum={false}
            animate={{ left: `${roamPos.x}%`, top: `${roamPos.y}%` }}
            transition={{ type: 'spring', stiffness: 32, damping: 15 }}
            onClick={() => {
              handlePetClean();
            }}
            className="fixed z-40 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing group flex flex-col items-center select-none"
            style={{ touchAction: 'none' }}
          >
            <div className="opacity-0 group-hover:opacity-100 transition-opacity mb-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[11px] font-medium shadow-md whitespace-nowrap flex items-center gap-2">
              <span>{pet.name} · {affinityInfo.bondTitle}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRoaming(false);
                }}
                className="text-blue-300 hover:underline cursor-pointer"
              >
                방으로 복귀
              </button>
            </div>
            <div className="relative flex flex-col items-center">
              <PixelPet
                form={pet.form}
                stage={pet.stage}
                actionState={pet.state === 'idle' ? 'walking' : pet.state}
                pixelSize={4.8}
                flipX={facingLeft}
                animateMotion={true}
              />
              <div className="w-12 h-2 bg-black/15 rounded-full blur-[2px] mx-auto mt-0.5" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          MINIMAL TOP NAVIGATION HEADER
         ===================================================================== */}
      <header
        className={`sticky top-0 z-30 h-14 border-b backdrop-blur-md ${
          isDark ? 'bg-[#16191f]/90 border-zinc-800' : 'bg-white/90 border-zinc-200/90'
        }`}
      >
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#1a73e8] text-white flex items-center justify-center font-bold text-xs tracking-tight">
              TD
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-semibold text-[15px] tracking-tight">TamaDesk</span>
              <span className={`hidden sm:inline text-xs tabular-nums ${muted}`}>
                {TODAY_DATE.getFullYear()}년 {TODAY_DATE.getMonth() + 1}월 {TODAY_DATE.getDate()}일
              </span>
            </div>
          </div>

          {/* Right Controls: Google Calendar Auth + Subtle Utilities */}
          <div className="flex items-center gap-2">
            {/* Daily Attendance Subtle Button */}
            <button
              type="button"
              onClick={handleDailyCheckIn}
              disabled={checkedInToday}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                checkedInToday
                  ? `${borderCol} ${muted} cursor-default`
                  : isDark
                  ? 'border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer'
                  : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700 cursor-pointer'
              }`}
            >
              <CalendarCheck2 size={14} className={checkedInToday ? 'text-emerald-600' : 'text-[#1a73e8]'} />
              <span>{checkedInToday ? '출석 완료' : '출석 체크'}</span>
            </button>

            {/* Google Calendar Connect / Account Button */}
            {googleUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => syncGoogleEvents()}
                  disabled={isSyncingGoogle}
                  title="Google 캘린더 새로고침"
                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                    isDark ? 'border-zinc-800 hover:bg-zinc-800 text-zinc-300' : 'border-zinc-200 hover:bg-zinc-50 text-zinc-600'
                  }`}
                >
                  <RefreshCw size={14} className={isSyncingGoogle ? 'animate-spin text-[#1a73e8]' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(true)}
                  className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    isDark ? 'border-zinc-700 bg-zinc-800/60 hover:bg-zinc-800' : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  {googleUser.picture ? (
                    <img src={googleUser.picture} alt="" className="w-5 h-5 rounded-full" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[#1a73e8] text-white text-[10px] flex items-center justify-center font-semibold">
                      {googleUser.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate">{googleUser.name}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setGoogleModalOpen(true)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-800/60 hover:bg-zinc-800 text-zinc-100'
                    : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800'
                }`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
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
                <span>Google 캘린더 로그인</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? '효과음 켜기' : '효과음 끄기'}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
              }`}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              title={isDark ? '라이트 모드' : '다크 모드'}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
              }`}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MAIN CONTAINER
         ===================================================================== */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* SECTION 1: GOOGLE-STYLE SEARCH BAR & CHROME SHORTCUTS STRIP */}
        <section className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Search Omnibar */}
            <form
              onSubmit={handleSearchSubmit}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-2 lg:w-[440px] shrink-0 transition-all focus-within:ring-2 focus-within:ring-[#1a73e8]/25 focus-within:border-[#1a73e8] ${
                isDark ? 'bg-[#1e2129] border-zinc-700/80' : 'bg-[#f8f9fa] border-zinc-200'
              }`}
            >
              <select
                value={searchEngine}
                onChange={(e) => setSearchEngine(e.target.value as SearchEngineId)}
                aria-label="검색엔진 선택"
                className={`text-xs font-semibold px-2 py-1 rounded-full cursor-pointer focus:outline-none ${
                  isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-white text-zinc-700 border border-zinc-200/80'
                }`}
              >
                <option value="google">Google</option>
                <option value="naver">Naver</option>
                <option value="youtube">YouTube</option>
                <option value="github">GitHub</option>
              </select>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={SEARCH_ENGINES[searchEngine].placeholder}
                className="flex-1 bg-transparent text-xs sm:text-sm focus:outline-none placeholder:text-zinc-400 min-w-0"
              />

              <button
                type="submit"
                aria-label="검색"
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-zinc-700 text-zinc-300' : 'hover:bg-zinc-200/70 text-zinc-600'
                }`}
              >
                <Search size={15} />
              </button>
            </form>

            {/* Divider */}
            <div className={`hidden lg:block w-px h-9 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`} />

            {/* Chrome-Style Shortcuts Horizontal Grid (Full CRUD) */}
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {shortcuts.map((sc) => {
                const favicon = getFaviconUrl(sc.url);
                const showImg = Boolean(favicon && !failedFavicons[sc.id]);
                return (
                  <div
                    key={sc.id}
                    className={`group relative flex flex-col items-center justify-center w-[76px] shrink-0 py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-zinc-800/70' : 'hover:bg-zinc-100/90'
                    }`}
                    onClick={() => window.open(sc.url, '_blank', 'noopener,noreferrer')}
                  >
                    {/* Hover 3-dot Edit/Delete trigger (Just like Google Chrome New Tab) */}
                    <button
                      type="button"
                      title="바로가기 수정 또는 삭제"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingShortcut(sc);
                        setShortcutModalOpen(true);
                      }}
                      className={`absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 rounded-full transition-opacity cursor-pointer ${
                        isDark ? 'hover:bg-zinc-700 text-zinc-300' : 'hover:bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      <MoreVertical size={12} />
                    </button>

                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center mb-1.5 border ${
                        isDark ? 'bg-[#1e2129] border-zinc-700/80' : 'bg-[#f1f3f4] border-zinc-200/70'
                      }`}
                    >
                      {showImg ? (
                        <img
                          src={favicon!}
                          alt={sc.title}
                          onError={() => setFailedFavicons((prev) => ({ ...prev, [sc.id]: true }))}
                          className="w-5 h-5 object-contain rounded-xs"
                        />
                      ) : (
                        <Globe size={16} className={muted} />
                      )}
                    </div>
                    <span className="text-[11px] font-medium truncate w-full text-center px-1">
                      {sc.title}
                    </span>
                  </div>
                );
              })}

              {/* Add New Shortcut Tile */}
              <button
                type="button"
                onClick={() => {
                  setEditingShortcut(null);
                  setShortcutModalOpen(true);
                }}
                className={`flex flex-col items-center justify-center w-[76px] shrink-0 py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-zinc-800/70' : 'hover:bg-zinc-100/90'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center mb-1.5 border border-dashed ${
                    isDark ? 'border-zinc-700 text-zinc-400' : 'border-zinc-300 text-zinc-500'
                  }`}
                >
                  <Plus size={17} />
                </div>
                <span className={`text-[11px] font-medium ${muted}`}>바로가기 추가</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: EXPANDED SCHEDULE CRUD WORKSPACE + SIDEBAR (AGENDA & AFFINITY TAMAGOTCHI) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* MAIN CALENDAR & CRUD TABLE (8.5 / 12 -> 8 cols on lg, 9 cols on xl) */}
          <div className={`lg:col-span-8 xl:col-span-9 rounded-2xl border overflow-hidden ${cardBg}`}>
            {/* Calendar Toolbar */}
            <div className={`px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${borderCol}`}>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={goPrevMonth}
                    aria-label="이전 달"
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={goToday}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    오늘
                  </button>
                  <button
                    type="button"
                    onClick={goNextMonth}
                    aria-label="다음 달"
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <h2 className="text-lg font-semibold tracking-tight tabular-nums">
                  {viewYear}년 {viewMonth + 1}월
                </h2>

                <span className={`hidden sm:inline text-xs tabular-nums ${muted}`}>
                  총 {filteredEvents.length}개 일정
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Event Search */}
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                    isDark ? 'bg-[#1e2129] border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  <Search size={13} className={muted} />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="일정 검색"
                    className="bg-transparent w-28 sm:w-36 focus:outline-none text-xs"
                  />
                </div>

                {/* Source Filter */}
                <div
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs ${
                    isDark ? 'bg-[#1e2129] border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  <Filter size={12} className={muted} />
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value as 'all' | 'local' | 'google')}
                    aria-label="일정 출처 필터"
                    className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="all">전체</option>
                    <option value="local">로컬 일정</option>
                    <option value="google">Google 캘린더</option>
                  </select>
                </div>

                {/* Month Grid vs CRUD List Switch */}
                <div className={`flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg}`}>
                  <button
                    type="button"
                    onClick={() => setCalendarView('month')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      calendarView === 'month'
                        ? isDark
                          ? 'bg-[#16191f] text-white shadow-2xs'
                          : 'bg-white text-zinc-900 shadow-2xs'
                        : muted
                    }`}
                  >
                    <CalendarIcon size={13} />
                    <span>월간</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarView('list')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      calendarView === 'list'
                        ? isDark
                          ? 'bg-[#16191f] text-white shadow-2xs'
                          : 'bg-white text-zinc-900 shadow-2xs'
                        : muted
                    }`}
                  >
                    <List size={13} />
                    <span>목록</span>
                  </button>
                </div>

                {/* Create Event Primary CTA */}
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setEventModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>새 일정</span>
                </button>
              </div>
            </div>

            {/* VIEW A: EXPANDED MONTHLY CALENDAR GRID */}
            {calendarView === 'month' ? (
              <div>
                {/* Weekday Header */}
                <div className={`grid grid-cols-7 border-b text-center text-[11px] font-semibold py-2 ${borderCol} ${muted}`}>
                  <div className="text-rose-500">일</div>
                  <div>월</div>
                  <div>화</div>
                  <div>수</div>
                  <div>목</div>
                  <div>금</div>
                  <div className="text-[#1a73e8]">토</div>
                </div>

                {/* Calendar Day Cells */}
                <div className="grid grid-cols-7">
                  {calendarCells.map((cell, idx) => {
                    const dayEvents = eventsByDate[cell.dateKey] || [];
                    const isToday = cell.dateKey === TODAY_KEY;
                    const isSelected = cell.dateKey === selectedDate;
                    const isSun = idx % 7 === 0;
                    const isSat = idx % 7 === 6;

                    return (
                      <div
                        key={cell.dateKey}
                        onClick={() => setSelectedDate(cell.dateKey)}
                        onDoubleClick={() => {
                          setSelectedDate(cell.dateKey);
                          setEditingEvent(null);
                          setEventModalOpen(true);
                        }}
                        className={`group min-h-[112px] sm:min-h-[124px] p-1.5 sm:p-2 border-b border-r transition-colors cursor-pointer flex flex-col ${borderCol} ${
                          idx % 7 === 6 ? 'border-r-0' : ''
                        } ${
                          isSelected
                            ? isDark
                              ? 'bg-[#1a73e8]/10'
                              : 'bg-blue-50/45'
                            : cell.isCurrentMonth
                            ? isDark
                              ? 'hover:bg-zinc-800/30'
                              : 'hover:bg-zinc-50/80'
                            : isDark
                            ? 'bg-[#12141a]/60 opacity-45'
                            : 'bg-zinc-50/60 opacity-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums ${
                              isToday
                                ? 'bg-[#1a73e8] text-white'
                                : isSun
                                ? 'text-rose-500'
                                : isSat
                                ? 'text-[#1a73e8]'
                                : ''
                            }`}
                          >
                            {cell.day}
                          </span>

                          {/* Quick + button on hover */}
                          <button
                            type="button"
                            title="이 날짜에 일정 추가"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(cell.dateKey);
                              setEditingEvent(null);
                              setEventModalOpen(true);
                            }}
                            className={`opacity-0 group-hover:opacity-100 p-0.5 rounded transition-opacity cursor-pointer ${
                              isDark ? 'hover:bg-zinc-700 text-zinc-400' : 'hover:bg-zinc-200 text-zinc-500'
                            }`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {/* Events inside cell */}
                        <div className="space-y-1 flex-1 overflow-hidden">
                          {dayEvents.slice(0, 3).map((ev) => {
                            const palette = EVENT_COLORS.find((c) => c.id === ev.color) || EVENT_COLORS[0];
                            return (
                              <div
                                key={ev.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDate(cell.dateKey);
                                  setEditingEvent(ev);
                                  setEventModalOpen(true);
                                }}
                                title={`${ev.title}${ev.allDay ? ' (종일)' : ` (${ev.startTime})`}`}
                                className={`px-1.5 py-0.5 rounded border text-[11px] font-medium truncate flex items-center gap-1 transition-opacity hover:opacity-85 ${
                                  isDark ? palette.pillDark : palette.pill
                                } ${ev.completed ? 'line-through opacity-55' : ''}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} />
                                {!ev.allDay && (
                                  <span className="text-[10px] opacity-75 tabular-nums hidden xl:inline">
                                    {ev.startTime}
                                  </span>
                                )}
                                <span className="truncate">{ev.title}</span>
                              </div>
                            );
                          })}
                          {dayEvents.length > 3 && (
                            <div className={`text-[10px] font-medium pl-1 ${muted}`}>
                              +{dayEvents.length - 3}개 더보기
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* VIEW B: FULL CRUD LIST / TABLE VIEW */
              <div className="overflow-x-auto">
                {filteredEvents.length === 0 ? (
                  <div className={`py-20 text-center text-sm ${muted}`}>
                    표시할 일정이 없습니다. 우측 상단의 '새 일정' 버튼으로 일정을 추가해 보세요.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-[11px] font-semibold ${borderCol} ${muted}`}>
                        <th className="py-3 px-4 w-10">상태</th>
                        <th className="py-3 px-4">날짜 및 시간</th>
                        <th className="py-3 px-4">일정 제목</th>
                        <th className="py-3 px-4 hidden md:table-cell">장소</th>
                        <th className="py-3 px-4">출처</th>
                        <th className="py-3 px-4 text-right">관리</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-xs ${isDark ? 'divide-zinc-800' : 'divide-zinc-100'}`}>
                      {filteredEvents.map((ev) => {
                        const palette = EVENT_COLORS.find((c) => c.id === ev.color) || EVENT_COLORS[0];
                        return (
                          <tr
                            key={ev.id}
                            className={`transition-colors ${
                              isDark ? 'hover:bg-zinc-800/40' : 'hover:bg-zinc-50/80'
                            }`}
                          >
                            <td className="py-3 px-4">
                              {ev.source === 'local' ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleEventCompleted(ev)}
                                  className={`w-4.5 h-4.5 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                                    ev.completed
                                      ? 'bg-[#1a73e8] border-[#1a73e8] text-white'
                                      : isDark
                                      ? 'border-zinc-600'
                                      : 'border-zinc-300'
                                  }`}
                                >
                                  {ev.completed && <Check size={11} strokeWidth={3} />}
                                </button>
                              ) : (
                                <span className={`w-2.5 h-2.5 rounded-full inline-block ${palette.dot}`} />
                              )}
                            </td>
                            <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                              <div className="font-medium">{ev.date}</div>
                              <div className={`text-[11px] ${muted}`}>
                                {ev.allDay ? '종일' : `${ev.startTime} - ${ev.endTime}`}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className={`font-semibold ${ev.completed ? 'line-through opacity-50' : ''}`}>
                                {ev.title}
                              </div>
                              {ev.description && (
                                <div className={`text-[11px] truncate max-w-xs mt-0.5 ${muted}`}>
                                  {ev.description}
                                </div>
                              )}
                            </td>
                            <td className={`py-3 px-4 hidden md:table-cell ${muted}`}>
                              {ev.location || '-'}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                  ev.source === 'google'
                                    ? 'bg-blue-500/10 text-[#1a73e8]'
                                    : isDark
                                    ? 'bg-zinc-800 text-zinc-300'
                                    : 'bg-zinc-100 text-zinc-600'
                                }`}
                              >
                                {ev.source === 'google' ? 'Google' : '로컬'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEvent(ev);
                                    setEventModalOpen(true);
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                                    isDark
                                      ? 'border-zinc-700 hover:bg-zinc-800 text-zinc-200'
                                      : 'border-zinc-200 hover:bg-zinc-100 text-zinc-700'
                                  }`}
                                >
                                  <Pencil size={11} />
                                  <span>수정</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEvent(ev)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-rose-600 hover:bg-rose-500/10 cursor-pointer transition-colors"
                                >
                                  <Trash2 size={11} />
                                  <span>삭제</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: SELECTED DAY CRUD AGENDA + IMMORTAL AFFINITY TAMAGOTCHI */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-5">
            {/* PANEL 1: SELECTED DAY AGENDA & QUICK MEMO */}
            <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col ${cardBg}`}>
              <div className="flex items-center justify-between mb-3.5">
                <div className={`flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg}`}>
                  <button
                    type="button"
                    onClick={() => setSideTab('agenda')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      sideTab === 'agenda'
                        ? isDark
                          ? 'bg-[#16191f] text-white'
                          : 'bg-white text-zinc-900 shadow-2xs'
                        : muted
                    }`}
                  >
                    일정 ({selectedDayEvents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSideTab('memo')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      sideTab === 'memo'
                        ? isDark
                          ? 'bg-[#16191f] text-white'
                          : 'bg-white text-zinc-900 shadow-2xs'
                        : muted
                    }`}
                  >
                    <StickyNote size={12} />
                    <span>메모</span>
                  </button>
                </div>

                <span className={`text-xs font-medium tabular-nums ${muted}`}>{selectedDate}</span>
              </div>

              {sideTab === 'agenda' ? (
                <div className="space-y-3">
                  {/* Event List for Selected Date with explicit Edit/Delete */}
                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                    {selectedDayEvents.length === 0 ? (
                      <div className={`py-8 text-center text-xs rounded-xl border border-dashed ${borderCol} ${muted}`}>
                        선택한 날짜에 등록된 일정이 없습니다.
                      </div>
                    ) : (
                      selectedDayEvents.map((ev) => {
                        const palette = EVENT_COLORS.find((c) => c.id === ev.color) || EVENT_COLORS[0];
                        return (
                          <div
                            key={ev.id}
                            className={`p-3 rounded-xl border transition-colors ${
                              isDark ? 'bg-[#1c2028] border-zinc-800' : 'bg-zinc-50/70 border-zinc-200/80'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                {ev.source === 'local' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleEventCompleted(ev)}
                                    title="완료 체크"
                                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                      ev.completed
                                        ? 'bg-[#1a73e8] border-[#1a73e8] text-white'
                                        : isDark
                                        ? 'border-zinc-600'
                                        : 'border-zinc-300 bg-white'
                                    }`}
                                  >
                                    {ev.completed && <Check size={10} strokeWidth={3} />}
                                  </button>
                                ) : (
                                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
                                )}
                                <div className="min-w-0">
                                  <div
                                    className={`text-xs font-semibold leading-snug break-words ${
                                      ev.completed ? 'line-through opacity-50' : ''
                                    }`}
                                  >
                                    {ev.title}
                                  </div>
                                  <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11px] ${muted}`}>
                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                      <Clock size={10} />
                                      {ev.allDay ? '종일' : `${ev.startTime} - ${ev.endTime}`}
                                    </span>
                                    {ev.location && (
                                      <span className="inline-flex items-center gap-0.5 truncate max-w-[120px]">
                                        <MapPin size={10} />
                                        {ev.location}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Explicit Update & Delete Buttons */}
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  title="일정 수정"
                                  onClick={() => {
                                    setEditingEvent(ev);
                                    setEventModalOpen(true);
                                  }}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    isDark ? 'hover:bg-zinc-700 text-zinc-400' : 'hover:bg-zinc-200/80 text-zinc-500'
                                  }`}
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  title="일정 삭제"
                                  onClick={() => handleDeleteEvent(ev)}
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Quick Inline Add Form */}
                  <form onSubmit={handleQuickCreate} className="space-y-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800">
                    <div className="flex gap-1.5">
                      <input
                        type="time"
                        value={quickTime}
                        onChange={(e) => setQuickTime(e.target.value)}
                        className={`w-[92px] px-2 py-1.5 rounded-lg border text-[11px] tabular-nums focus:outline-none focus:border-[#1a73e8] ${
                          isDark ? 'bg-[#1e2129] border-zinc-700' : 'bg-zinc-50 border-zinc-200'
                        }`}
                      />
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder="빠른 일정 추가..."
                        className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#1a73e8] ${
                          isDark ? 'bg-[#1e2129] border-zinc-700' : 'bg-zinc-50 border-zinc-200'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={!quickTitle.trim() || isSavingEvent}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                      >
                        추가
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <textarea
                  value={memoText}
                  onChange={(e) => setMemoText(e.target.value)}
                  rows={10}
                  placeholder="간단한 회의록이나 메모를 작성하세요 (자동 저장)"
                  className={`w-full rounded-xl border p-3 text-xs leading-relaxed resize-none focus:outline-none focus:border-[#1a73e8] ${
                    isDark ? 'bg-[#1e2129] border-zinc-800' : 'bg-zinc-50 border-zinc-200'
                  }`}
                />
              )}
            </div>

            {/* PANEL 2: IMMORTAL AFFINITY TAMAGOTCHI COMPANION */}
            <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardBg}`}>
              {/* Pet Header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{pet.name}</span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-[#1a73e8]">
                      {affinityInfo.bondTitle}
                    </span>
                  </div>
                  <div className={`text-[11px] mt-0.5 tabular-nums ${muted}`}>
                    친밀도 {pet.affinity} · 보유 {points} pt
                  </div>
                </div>

                {/* Free-Roam Toggle */}
                <button
                  type="button"
                  onClick={() => setIsRoaming(!isRoaming)}
                  title={isRoaming ? '방으로 돌아오기' : '화면 자유 산책'}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                    isRoaming
                      ? 'border-[#1a73e8] bg-blue-500/10 text-[#1a73e8]'
                      : isDark
                      ? 'border-zinc-700 hover:bg-zinc-800 text-zinc-300'
                      : 'border-zinc-200 hover:bg-zinc-50 text-zinc-600'
                  }`}
                >
                  {isRoaming ? <Home size={12} /> : <Footprints size={12} />}
                  <span>{isRoaming ? '방 복귀' : '산책'}</span>
                </button>
              </div>

              {/* Cozy Room Stage (Dims gently into night mode when sleeping!) */}
              <div
                onClick={pet.state === 'sleeping' ? handleToggleSleep : handlePetClean}
                title={pet.state === 'sleeping' ? '클릭해서 깨우기' : '클릭해서 쓰다듬기 (친밀도 +5)'}
                className={`relative h-40 rounded-xl border overflow-hidden flex items-center justify-center cursor-pointer transition-colors duration-500 ${
                  pet.state === 'sleeping'
                    ? 'bg-[#1c2233] border-[#2d364d]'
                    : `${currentRoomTheme.bg} ${currentRoomTheme.border}`
                }`}
              >
                {/* Night-time subtle starlight dots when sleeping */}
                {pet.state === 'sleeping' && (
                  <div className="pointer-events-none absolute inset-0">
                    <span className="absolute top-3 left-8 w-1 h-1 rounded-full bg-indigo-200/70 animate-pulse" />
                    <span className="absolute top-6 right-10 w-1.5 h-1.5 rounded-full bg-amber-200/70 animate-pulse" />
                    <span className="absolute top-4 left-1/2 w-1 h-1 rounded-full bg-blue-200/60 animate-pulse" />
                    <Moon size={13} className="absolute top-3 right-3 text-amber-200/80" />
                  </div>
                )}

                {/* Placed Room Decor */}
                {ROOM_DECOR_CATALOG.filter((d) => equippedDecor.includes(d.id)).map((decor) => (
                  <div
                    key={decor.id}
                    className={`absolute ${DECOR_POSITIONS[decor.id] || 'bottom-2 left-2'} p-1.5 rounded-lg shadow-2xs pointer-events-none transition-opacity ${
                      pet.state === 'sleeping' ? 'bg-white/15 opacity-60' : 'bg-white/75'
                    }`}
                  >
                    {renderDecorIcon(decor.category, 14)}
                  </div>
                ))}

                {isRoaming ? (
                  <div className="text-center px-4">
                    <div
                      className={`text-xs font-semibold ${
                        pet.state === 'sleeping' ? 'text-indigo-200' : currentRoomTheme.text
                      }`}
                    >
                      화면 산책 중
                    </div>
                    <div className={`text-[11px] mt-0.5 ${pet.state === 'sleeping' ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      상단 '방 복귀'를 누르면 방으로 돌아옵니다.
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 flex flex-col items-center -mt-2">
                    <PixelPet
                      form={pet.form}
                      stage={pet.stage}
                      actionState={pet.state}
                      pixelSize={4.4}
                      animateMotion={true}
                    />
                    <div
                      className={`w-12 h-1.5 rounded-full mt-0.5 ${
                        pet.state === 'sleeping' ? 'bg-black/35' : 'bg-black/10'
                      }`}
                    />
                  </div>
                )}

                <span
                  className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap max-w-[92%] truncate ${
                    pet.state === 'sleeping' ? 'bg-black/45 text-indigo-100' : 'bg-white/85 text-zinc-700'
                  }`}
                >
                  {pet.statusNote}
                </span>
              </div>

              {/* Quick Form Selector Strip (6 distinct forms) */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {PET_FORMS.map((f) => {
                  const active = pet.form === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleSelectForm(f.id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors shrink-0 flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#1a73e8] text-white'
                          : isDark
                          ? 'bg-[#1e2129] text-zinc-400 hover:text-zinc-200'
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : f.accentDot}`} />
                      <span>{f.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Affinity + Fullness + Energy Meters (No Death!) */}
              <div className="space-y-2.5">
                {/* Primary Affinity Progress */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold inline-flex items-center gap-1 text-[#1a73e8]">
                      <Heart size={11} fill="currentColor" />
                      <span>친밀도 ({affinityInfo.label})</span>
                    </span>
                    <span className={`tabular-nums ${muted}`}>
                      {pet.affinity} / {affinityInfo.nextAffinity}
                    </span>
                  </div>
                  <div className={`h-1.5 rounded-full overflow-hidden ${subBg}`}>
                    <div
                      className="h-full bg-[#1a73e8] rounded-full transition-all duration-300"
                      style={{ width: `${affinityInfo.progress}%` }}
                    />
                  </div>
                </div>

                {/* Secondary Fullness & Energy */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className={muted}>포만감</span>
                      <span className="font-medium tabular-nums">{Math.round(pet.fullness)}%</span>
                    </div>
                    <div className={`h-1.5 rounded-full overflow-hidden ${subBg}`}>
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${pet.fullness}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className={muted}>에너지</span>
                      <span className="font-medium tabular-nums">{Math.round(pet.energy)}%</span>
                    </div>
                    <div className={`h-1.5 rounded-full overflow-hidden ${subBg}`}>
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all duration-300"
                        style={{ width: `${pet.energy}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Care Actions Grid */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={handleFeed}
                  className={`flex flex-col items-center justify-center py-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? 'border-zinc-800 bg-[#1c2028] hover:border-zinc-700'
                      : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  <Utensils size={14} className="mb-1 text-emerald-600" />
                  <span>간식</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenPlay}
                  className={`flex flex-col items-center justify-center py-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? 'border-zinc-800 bg-[#1c2028] hover:border-zinc-700'
                      : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  <Gamepad2 size={14} className="mb-1 text-[#1a73e8]" />
                  <span>놀기</span>
                </button>
                <button
                  type="button"
                  onClick={handlePetClean}
                  className={`flex flex-col items-center justify-center py-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? 'border-zinc-800 bg-[#1c2028] hover:border-zinc-700'
                      : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  <Sparkles size={14} className="mb-1 text-amber-500" />
                  <span>쓰담</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSleep}
                  className={`flex flex-col items-center justify-center py-2 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? 'border-zinc-800 bg-[#1c2028] hover:border-zinc-700'
                      : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  {pet.state === 'sleeping' ? (
                    <Sun size={14} className="mb-1 text-amber-500" />
                  ) : (
                    <Moon size={14} className="mb-1 text-indigo-500" />
                  )}
                  <span>{pet.state === 'sleeping' ? '깨우기' : '휴식'}</span>
                </button>
              </div>

              {/* Room & Evolution Links */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-200/60 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setPetModal('room')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-600'
                  }`}
                >
                  <Palette size={13} />
                  <span>방 꾸미기</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPetModal('evolution')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-600'
                  }`}
                >
                  <Award size={13} />
                  <span>형태 · 도감</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          MODALS
         ===================================================================== */}
      <GoogleConnectModal
        isOpen={googleModalOpen}
        onClose={() => setGoogleModalOpen(false)}
        user={googleUser}
        isSyncing={isSyncingGoogle}
        errorMsg={googleError}
        onLogin={handleGoogleLogin}
        onLogout={handleGoogleLogout}
        onSyncNow={() => syncGoogleEvents()}
        isDark={isDark}
      />

      <EventModal
        isOpen={eventModalOpen}
        initialDate={selectedDate}
        editingEvent={editingEvent}
        isGoogleConnected={Boolean(googleAccessToken)}
        isSaving={isSavingEvent}
        isDark={isDark}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
      />

      <ShortcutModal
        isOpen={shortcutModalOpen}
        editingShortcut={editingShortcut}
        isDark={isDark}
        onClose={() => {
          setShortcutModalOpen(false);
          setEditingShortcut(null);
        }}
        onSave={handleSaveShortcut}
        onDelete={handleDeleteShortcut}
      />

      <PetModals
        activeModal={petModal}
        onClose={() => setPetModal(null)}
        pet={pet}
        points={points}
        ownedDecor={ownedDecor}
        equippedDecor={equippedDecor}
        roomPalette={roomPalette}
        isDark={isDark}
        onSetRoomPalette={setRoomPalette}
        onToggleOrBuyDecor={handleToggleOrBuyDecor}
        onReward={(pts, aff, note) => addPetBond(aff, pts, note)}
        onSelectStagePreview={(stage: PetStage) => {
          const info = AFFINITY_STAGES.find((s) => s.stage === stage);
          setPet((prev) => ({
            ...prev,
            stage,
            affinity: Math.max(prev.affinity, info?.minAffinity || 0),
            statusNote: `'${info?.label || stage}' 성장 단계로 전환되었습니다.`,
          }));
        }}
        onSelectForm={handleSelectForm}
      />

      {/* SUBTLE TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-medium shadow-lg border border-zinc-800"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
