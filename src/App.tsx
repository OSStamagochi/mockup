import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Utensils,
  Gamepad2,
  Moon,
  Sun,
  Sparkles,
  Search,
  Plus,
  X,
  Calendar as CalendarIcon,
  StickyNote,
  Palette,
  Trophy,
  Coins,
  ChevronRight,
  ChevronDown,
  Trash2,
  Flame,
  Heart,
  Zap,
  Sparkle,
  Settings2,
  Compass,
  Home,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Check,
  MapPin,
  Footprints,
} from 'lucide-react';

// --- SOUND ENGINE ---
let audioCtx: AudioContext | null = null;
const playSound = (type: 'blip' | 'eat' | 'error' | 'happy' | 'coin') => {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'blip') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === 'eat') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.09);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === 'happy') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.07);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch (e) {
    console.error('Audio error', e);
  }
};

type PetState = 'idle' | 'eating' | 'playing' | 'sleeping' | 'dead';
type PetStage = 'egg' | 'baby' | 'teen' | 'adult' | 'king';
type PetVariant = 'normal' | 'good' | 'bad';

type ShortcutItem = {
  id: number;
  title: string;
  subtitle: string;
  url: string;
  icon: string;
  badgeColor: string;
};

type TodoItem = {
  id: number;
  text: string;
  done: boolean;
  reward: number;
};

type RoomItem = {
  id: string;
  name: string;
  emoji: string;
  price: number;
  position: string;
};

const ROOM_SHOP_ITEMS: RoomItem[] = [
  { id: 'plant', name: '몬스테라 화분', emoji: '🪴', price: 30, position: 'bottom-1.5 left-2' },
  { id: 'lamp', name: '미니 무드등', emoji: '🛋️', price: 50, position: 'bottom-1.5 right-2' },
  { id: 'poster', name: '픽셀 액자', emoji: '🖼️', price: 40, position: 'top-1.5 left-2' },
  { id: 'clock', name: '탁상 시계', emoji: '🕰️', price: 45, position: 'top-1.5 right-2' },
  { id: 'crown', name: '골드 트로피', emoji: '🏆', price: 80, position: 'bottom-1.5 left-7' },
  { id: 'star', name: '블루 스타', emoji: '🌟', price: 60, position: 'top-1 left-1/2 -translate-x-1/2' },
];

const ROOM_WALLPAPERS = [
  { id: 'toss_blue', name: '토스 소프트 블루', bg: 'bg-[#e8f3ff]', border: 'border-[#c9e2ff]' },
  { id: 'mint', name: '민트 그레이', bg: 'bg-[#e5f7f0]', border: 'border-[#bce8d8]' },
  { id: 'warm', name: '웜 코튼', bg: 'bg-[#fff3e0]', border: 'border-[#ffe0b2]' },
  { id: 'lavender', name: '라벤더 미스트', bg: 'bg-[#f3e8ff]', border: 'border-[#e0c8ff]' },
];

// --- CSS PIXEL ART ENGINE (16x16) ---
const SPRITES = {
  egg: [
    "      1111      ",
    "     122221     ",
    "    12222221    ",
    "   1223333221   ",
    "  122333333221  ",
    "  122233332221  ",
    " 12222222222221 ",
    " 12233322333221 ",
    " 12333333333321 ",
    " 12233333333221 ",
    "  122233332221  ",
    "  122222222221  ",
    "   1222222221   ",
    "    11111111    ",
    "                ",
    "                "
  ],
  baby: [
    "                ",
    "                ",
    "    11111111    ",
    "   1222222221   ",
    "  122222222221  ",
    " 12212222221221 ",
    " 12221222212221 ",
    " 12212222221221 ",
    " 12222222222221 ",
    " 12221111112221 ",
    "  122222222221  ",
    "   1222222221   ",
    "    11111111    ",
    "                ",
    "                ",
    "                "
  ],
  teen: [
    "                ",
    "   111    111   ",
    "  12221  12221  ",
    "  122211112221  ",
    "   1222222221   ",
    "  122222222221  ",
    "  121122221121  ",
    "  121122221121  ",
    "  122223322221  ",
    "   1222222221   ",
    "   1222222221   ",
    "  122211112221  ",
    "  1111    1111  ",
    "                ",
    "                ",
    "                "
  ],
  adult_good: [
    "  111      111  ",
    " 12221    12221 ",
    " 12221111112221 ",
    "  122222222221  ",
    " 12222222222221 ",
    " 12111222211121 ",
    " 12111222211121 ",
    " 12222233222221 ",
    "  122222222221  ",
    "  122222222221  ",
    " 12222222222221 ",
    " 12221111112221 ",
    "  111      111  ",
    "                ",
    "                ",
    "                "
  ],
  adult_bad: [
    "                ",
    " 11          11 ",
    " 121        121 ",
    " 12211111111221 ",
    "  122222222221  ",
    "  121122221121  ",
    "  121122221121  ",
    "  122222222221  ",
    "  122211112221  ",
    "   1222222221   ",
    "   1122222211   ",
    "     111111     ",
    "                ",
    "                ",
    "                ",
    "                "
  ],
  king: [
    "  141  141  141 ",
    "  1441144411441 ",
    "  1444444444441 ",
    "  1111111111111 ",
    " 122222222222221",
    " 121112222111221",
    " 121112222111221",
    " 122222332222221",
    " 122221111222221",
    "  1222222222221 ",
    " 122222222222221",
    " 122211111112221",
    "  111       111 ",
    "                ",
    "                ",
    "                "
  ],
  dead: [
    "                ",
    "                ",
    "      1111      ",
    "    11222211    ",
    "   1222222221   ",
    "  121222222121  ",
    "  122122221221  ",
    "  121222222121  ",
    "  122222222221  ",
    "   1211111121   ",
    "    12222221    ",
    "     111111     ",
    "                ",
    "                ",
    "                ",
    "                "
  ]
};

const PixelArt = ({
  spriteKey,
  isBlinking,
  scale = 1,
  flipX = false,
}: {
  spriteKey: keyof typeof SPRITES;
  isBlinking?: boolean;
  scale?: number;
  flipX?: boolean;
}) => {
  const sprite = SPRITES[spriteKey] || SPRITES.baby;
  const colors: Record<string, string> = {
    '.': 'transparent',
    ' ': 'transparent',
    '1': '#191f28',
    '2': '#ffffff',
    '3': '#ff7b89',
    '4': '#ffb800',
  };

  return (
    <div
      className={`flex flex-col drop-shadow-sm ${isBlinking ? 'animate-blink' : ''}`}
      style={{ transform: `scale(${scale}) scaleX(${flipX ? -1 : 1})` }}
    >
      {sprite.map((row, y) => (
        <div key={y} className="flex">
          {row.split('').map((char, x) => (
            <div
              key={`${x}-${y}`}
              className="w-[4.5px] h-[4.5px] sm:w-[5px] sm:h-[5px]"
              style={{ backgroundColor: colors[char] || 'transparent' }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

const SEARCH_ENGINES = {
  G: {
    name: 'Google',
    badge: 'G',
    chipBg: 'bg-[#e8f3ff] text-[#3182f6]',
    placeholder: 'Google에서 무엇이든 검색해보세요',
    url: 'https://www.google.com/search?q=',
  },
  N: {
    name: 'Naver',
    badge: 'N',
    chipBg: 'bg-[#e6f9f0] text-[#00c73c]',
    placeholder: '네이버에서 검색어를 입력하세요',
    url: 'https://search.naver.com/search.naver?query=',
  },
  Y: {
    name: 'Yahoo',
    badge: 'Y',
    chipBg: 'bg-[#f3e8ff] text-[#7c3aed]',
    placeholder: 'Yahoo에서 검색어를 입력하세요',
    url: 'https://search.yahoo.com/search?p=',
  },
  D: {
    name: 'DuckDuckGo',
    badge: 'D',
    chipBg: 'bg-[#fff4e5] text-[#f59e0b]',
    placeholder: 'DuckDuckGo에서 프라이빗하게 검색하세요',
    url: 'https://duckduckgo.com/?q=',
  },
};

const INITIAL_SHORTCUTS: ShortcutItem[] = [
  {
    id: 1,
    title: 'GitHub',
    subtitle: '오픈소스 저장소',
    url: 'https://github.com/OSStamagochi/tamagochi',
    icon: '🐙',
    badgeColor: 'bg-[#f2f4f6]',
  },
  {
    id: 2,
    title: 'YouTube',
    subtitle: '미디어 · 강의',
    url: 'https://www.youtube.com',
    icon: '▶️',
    badgeColor: 'bg-[#ffebee]',
  },
  {
    id: 3,
    title: '학사 포털 LMS',
    subtitle: '강의실 · 과제 확인',
    url: 'https://hisnet.handong.edu',
    icon: '🎓',
    badgeColor: 'bg-[#e8f3ff]',
  },
  {
    id: 4,
    title: 'Notion 워크스페이스',
    subtitle: '팀 회의록 · 문서',
    url: 'https://www.notion.so',
    icon: '📝',
    badgeColor: 'bg-[#fff4e5]',
  },
  {
    id: 5,
    title: 'ChatGPT',
    subtitle: 'AI 코딩 어시스턴트',
    url: 'https://chatgpt.com',
    icon: '🤖',
    badgeColor: 'bg-[#e6f9f0]',
  },
  {
    id: 6,
    title: '',
    subtitle: '자주 쓰는 링크 연결',
    url: '',
    icon: '➕',
    badgeColor: 'bg-[#f2f4f6]',
  },
];

const INITIAL_TODOS: TodoItem[] = [
  { id: 1, text: '오픈소스 Tamagotchi 선정 이유 및 개선 목적 정리', done: true, reward: 15 },
  { id: 2, text: '페이지 자유 산책(Free-Roam) 다마고치 인터랙션 확인', done: true, reward: 15 },
  { id: 3, text: '진화 시스템 · 미니게임 · 방 꾸미기 시연하기', done: false, reward: 20 },
  { id: 4, text: '집중 타이머 켜고 25분 프로젝트 몰입하기', done: false, reward: 30 },
];

// Landmarks where the roaming Tamagotchi can walk around the screen
const ROAM_LANDMARKS = [
  { name: '검색창 위', x: 28, y: 20, msg: '궁금한 건 바로 검색해 보세요! (+5 EXP) 🔍' },
  { name: 'GitHub 카드 위', x: 18, y: 45, msg: '오늘도 잔디 심으러 가볼까요? 🌱' },
  { name: '바로가기 보드 중앙', x: 38, y: 58, msg: '원하는 카드로 저를 드래그해서 옮겨보세요! 🐾' },
  { name: '오늘의 미션 & 메모장', x: 68, y: 27, msg: '할 일을 체크하면 코인이 쌓여요! 💸' },
  { name: '출석 & 캘린더 위젯', x: 73, y: 58, msg: '오늘 일정도 깔끔하게 정리되어 있네요 📅' },
  { name: '대시보드 중앙 라운지', x: 50, y: 42, msg: '화면 곳곳을 산책하니까 기분이 최고예요! 💙' },
];

export default function App() {
  // Live Clock
  const [nowTime, setNowTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNowTime(new Date()), 10000);
    return () => clearInterval(t);
  }, []);

  // Dark Mode Toggle (Toss Light #f2f4f6 vs Toss Dark #101013)
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('tama_toss_dark') === 'true';
  });

  // Search Engine State
  const [engine, setEngine] = useState<keyof typeof SEARCH_ENGINES>(() => {
    return (localStorage.getItem('tama_search_engine') as keyof typeof SEARCH_ENGINES) || 'G';
  });
  const [searchQuery, setSearchQuery] = useState('');

  // 6 Shortcuts State
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => {
    const saved = localStorage.getItem('tama_shortcuts_toss');
    return saved ? JSON.parse(saved) : INITIAL_SHORTCUTS;
  });
  const [editingShortcut, setEditingShortcut] = useState<ShortcutItem | null>(null);

  // Productivity Hub: Tabs ('todo' | 'memo') + Pomodoro Focus Timer
  const [noteTab, setNoteTab] = useState<'todo' | 'memo'>('todo');
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    const saved = localStorage.getItem('tama_todos_toss');
    return saved ? JSON.parse(saved) : INITIAL_TODOS;
  });
  const [newTodoText, setNewTodoText] = useState('');
  const [memo, setMemo] = useState<string>(() => {
    return (
      localStorage.getItem('tama_memo_toss') ||
      `📌 오픈소스 개선 프로젝트 메모\n• 기존 육성 방식을 넘어 진화 시스템, 미니게임, 방 꾸미기, 출석체크, 바로가기/일정 대시보드 통합\n• 다마고치가 화면 전체를 자유롭게 산책하며 사용자와 상호작용합니다.`
    );
  });

  // Pomodoro Timer (25m default)
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  // Calendar & Attendance State
  const todayStr = '2026-11-30';
  const [attendedDates, setAttendedDates] = useState<string[]>(() => {
    const saved = localStorage.getItem('tama_attendance_toss');
    return saved ? JSON.parse(saved) : ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [schedules, setSchedules] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem('tama_schedules_toss');
    return saved
      ? JSON.parse(saved)
      : {
          '2026-11-28': ['오픈소스 후보 비교 분석'],
          '2026-11-30': ['토스 스타일 UI/UX & 자유 이동 다마고치 발표', '신규 기능 시연'],
        };
  });
  const [newScheduleText, setNewScheduleText] = useState('');

  // Pet & Economy State
  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem('tama_coins_toss');
    return saved ? Number(saved) : 240;
  });
  const [ownedItems, setOwnedItems] = useState<string[]>(() => {
    const saved = localStorage.getItem('tama_owned_items_toss');
    return saved ? JSON.parse(saved) : ['plant', 'star'];
  });
  const [equippedItems, setEquippedItems] = useState<string[]>(() => {
    const saved = localStorage.getItem('tama_equipped_items_toss');
    return saved ? JSON.parse(saved) : ['plant', 'star'];
  });
  const [roomWall, setRoomWall] = useState<string>(() => {
    return localStorage.getItem('tama_room_wall_toss') || 'toss_blue';
  });

  // --- FREE-ROAMING TAMAGOTCHI STATE ---
  const [isRoaming, setIsRoaming] = useState<boolean>(true);
  const [roamPos, setRoamPos] = useState<{ x: number; y: number }>({ x: 46, y: 40 });
  const [facingLeft, setFacingLeft] = useState<boolean>(false);
  const [roamBubble, setRoamBubble] = useState<string>(
    '페이지 안을 자유롭게 산책 중이에요! 드래그하거나 클릭해 보세요 🐾'
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const [pet, setPet] = useState<{
    name: string;
    fullness: number;
    happiness: number;
    energy: number;
    exp: number;
    poops: number;
    state: PetState;
    stage: PetStage;
    variant: PetVariant;
    statusMsg: string;
  }>({
    name: '타마',
    fullness: 92,
    happiness: 96,
    energy: 88,
    exp: 50,
    poops: 0,
    state: 'idle',
    stage: 'baby',
    variant: 'good',
    statusMsg: '자유 산책 모드로 화면을 돌아다니고 있어요!',
  });

  // Modals: 'minigame' | 'room' | 'evolution' | null
  const [activeModal, setActiveModal] = useState<'minigame' | 'room' | 'evolution' | null>(null);

  // Mini-game states
  const [rpsResult, setRpsResult] = useState<string | null>(null);
  const [starScore, setStarScore] = useState<number>(0);
  const [starTarget, setStarTarget] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isStarPlaying, setIsStarPlaying] = useState<boolean>(false);

  // Save states
  useEffect(() => localStorage.setItem('tama_toss_dark', String(isDark)), [isDark]);
  useEffect(() => localStorage.setItem('tama_search_engine', engine), [engine]);
  useEffect(() => localStorage.setItem('tama_shortcuts_toss', JSON.stringify(shortcuts)), [shortcuts]);
  useEffect(() => localStorage.setItem('tama_todos_toss', JSON.stringify(todos)), [todos]);
  useEffect(() => localStorage.setItem('tama_memo_toss', memo), [memo]);
  useEffect(() => localStorage.setItem('tama_attendance_toss', JSON.stringify(attendedDates)), [attendedDates]);
  useEffect(() => localStorage.setItem('tama_schedules_toss', JSON.stringify(schedules)), [schedules]);
  useEffect(() => localStorage.setItem('tama_coins_toss', String(coins)), [coins]);
  useEffect(() => {
    localStorage.setItem('tama_owned_items_toss', JSON.stringify(ownedItems));
    localStorage.setItem('tama_equipped_items_toss', JSON.stringify(equippedItems));
    localStorage.setItem('tama_room_wall_toss', roomWall);
  }, [ownedItems, equippedItems, roomWall]);

  // Pomodoro Timer Loop
  useEffect(() => {
    if (!pomoRunning) return;
    const interval = setInterval(() => {
      setPomoSeconds((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          playSound('coin');
          setCoins((c) => c + 40);
          setPet((p) => ({ ...p, exp: p.exp + 25, statusMsg: '집중 타이머 완료! +40P & +25 EXP 획득 🔥' }));
          return 25 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [pomoRunning]);

  // Autonomous Free-Roaming Movement Loop
  useEffect(() => {
    if (!isRoaming || pet.state === 'sleeping') return;

    const roamTimer = setInterval(() => {
      const spot = ROAM_LANDMARKS[Math.floor(Math.random() * ROAM_LANDMARKS.length)];
      const jitterX = (Math.random() - 0.5) * 12;
      const jitterY = (Math.random() - 0.5) * 10;
      const nextX = Math.max(12, Math.min(86, spot.x + jitterX));
      const nextY = Math.max(16, Math.min(72, spot.y + jitterY));
      setFacingLeft(nextX < roamPos.x);
      setRoamPos({ x: nextX, y: nextY });
      setRoamBubble(spot.msg);
    }, 4200);

    return () => clearInterval(roamTimer);
  }, [isRoaming, pet.state, roamPos.x]);

  // Automatic Pet Stat & Evolution Loop
  useEffect(() => {
    const timer = setInterval(() => {
      setPet((prev) => {
        if (prev.state === 'dead') return prev;
        let { name, fullness, happiness, energy, exp, poops, state, stage, variant, statusMsg } = prev;

        if (state === 'sleeping') {
          energy = Math.min(100, energy + 4);
          fullness = Math.max(0, fullness - 0.4);
        } else {
          fullness = Math.max(0, fullness - 0.6);
          happiness = Math.max(0, happiness - 0.3);
          energy = Math.max(0, energy - 0.3);
        }

        if (stage === 'egg' && exp >= 20) {
          stage = 'baby';
          statusMsg = '축하해요! 알에서 베이비(BABY)로 부화했어요 🐣';
          setRoamBubble('알에서 깨어났어요! 반가워요 🐣');
          playSound('happy');
        } else if (stage === 'baby' && exp >= 60) {
          stage = 'teen';
          statusMsg = '무럭무럭 자라 청소년기(TEEN)로 진화했어요 🌱';
          setRoamBubble('청소년기로 진화했어요! 더 빠르게 산책할 수 있어요 🌱');
          playSound('happy');
        } else if (stage === 'teen' && exp >= 120) {
          stage = 'adult';
          statusMsg = '멋진 성체(ADULT) 다마고치로 성장했어요 ✨';
          setRoamBubble('짜잔! 성체 다마고치로 진화했어요 ✨');
          playSound('happy');
        } else if (stage === 'adult' && exp >= 200) {
          stage = 'king';
          statusMsg = '최종 진화 달성! 왕관을 쓴 킹(KING) 다마고치가 되었어요 👑';
          setRoamBubble('전설의 킹 다마고치 등극! 👑');
          playSound('happy');
        }

        return { name, fullness, happiness, energy, exp, poops, state, stage, variant, statusMsg };
      });
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  // Handlers
  const movePetToSpot = (xPercent: number, yPercent: number, customMsg?: string) => {
    playSound('blip');
    if (!isRoaming) setIsRoaming(true);
    setFacingLeft(xPercent < roamPos.x);
    setRoamPos({ x: xPercent, y: yPercent });
    if (customMsg) {
      setRoamBubble(customMsg);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    playSound('blip');
    movePetToSpot(32, 18, `${SEARCH_ENGINES[engine].name} 검색 완료! +5 EXP 획득 🔍`);
    const targetUrl = SEARCH_ENGINES[engine].url + encodeURIComponent(searchQuery.trim());
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setPet((prev) => ({
      ...prev,
      exp: prev.exp + 5,
      statusMsg: `${SEARCH_ENGINES[engine].name} 검색으로 +5 EXP를 획득했어요`,
    }));
    setSearchQuery('');
  };

  const handleAttendance = () => {
    if (attendedDates.includes(todayStr)) {
      playSound('error');
      return;
    }
    playSound('coin');
    setAttendedDates((prev) => [...prev, todayStr]);
    setCoins((c) => c + 50);
    movePetToSpot(72, 55, '출석 체크 보상 +50원 & +20 EXP 도착! 🎉');
    setPet((prev) => ({
      ...prev,
      exp: prev.exp + 20,
      happiness: Math.min(100, prev.happiness + 15),
      statusMsg: '오늘 출석 체크 완료! +50P와 +20 EXP를 받았어요 🎉',
    }));
  };

  const handleToggleTodo = (id: number) => {
    playSound('coin');
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextDone = !t.done;
          if (nextDone) {
            setCoins((c) => c + t.reward);
            setPet((p) => ({
              ...p,
              exp: p.exp + 10,
              statusMsg: `미션 완료! +${t.reward}P & +10 EXP를 받았어요 ✅`,
            }));
            movePetToSpot(68, 28, `미션 클리어! +${t.reward}P 적립 완료 💙`);
          }
          return { ...t, done: nextDone };
        }
        return t;
      })
    );
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    playSound('blip');
    setTodos((prev) => [...prev, { id: Date.now(), text: newTodoText.trim(), done: false, reward: 15 }]);
    setNewTodoText('');
  };

  const handleDeleteTodo = (id: number) => {
    playSound('blip');
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScheduleText.trim()) return;
    playSound('blip');
    setSchedules((prev) => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] || []), newScheduleText.trim()],
    }));
    setNewScheduleText('');
  };

  const handleRemoveSchedule = (date: string, idx: number) => {
    playSound('blip');
    setSchedules((prev) => ({
      ...prev,
      [date]: (prev[date] || []).filter((_, i) => i !== idx),
    }));
  };

  // Pet Actions (Bottom-right 4 buttons: FEED, PLAY, CLEAN, SLEEP)
  const feedPet = () => {
    if (pet.state === 'sleeping') {
      playSound('error');
      setRoamBubble('잠자는 중에는 간식을 먹을 수 없어요 💤');
      return;
    }
    playSound('eat');
    setRoamBubble('냠냠! 맛있는 간식 고마워요 🍔 (+10 EXP)');
    setPet((prev) => ({
      ...prev,
      state: 'eating',
      fullness: Math.min(100, prev.fullness + 22),
      exp: prev.exp + 10,
      statusMsg: '맛있는 간식을 먹고 포만감과 경험치가 올랐어요 (+10 EXP)',
    }));
    setTimeout(() => {
      setPet((prev) => (prev.state === 'eating' ? { ...prev, state: 'idle' } : prev));
    }, 1800);
  };

  const playWithPet = () => {
    if (pet.state === 'sleeping') {
      playSound('error');
      setRoamBubble('잠자는 중이에요! 먼저 깨워주세요 💤');
      return;
    }
    playSound('happy');
    setActiveModal('minigame');
    setRoamBubble('신나는 미니게임으로 포인트를 모아봐요! 🎮');
    setPet((prev) => ({
      ...prev,
      state: 'playing',
      happiness: Math.min(100, prev.happiness + 15),
      energy: Math.max(0, prev.energy - 5),
      exp: prev.exp + 10,
      statusMsg: '미니게임으로 포인트와 경험치를 획득해 보세요 🎮',
    }));
    setTimeout(() => {
      setPet((prev) => (prev.state === 'playing' ? { ...prev, state: 'idle' } : prev));
    }, 2000);
  };

  const cleanPet = () => {
    playSound('blip');
    setRoamBubble('반짝반짝 깨끗해졌어요! 기분 최고 ✨');
    if (pet.poops > 0) {
      setCoins((c) => c + 15);
      setPet((prev) => ({
        ...prev,
        poops: 0,
        happiness: Math.min(100, prev.happiness + 12),
        exp: prev.exp + 10,
        statusMsg: '깨끗하게 청소 완료! 보너스 +15P 획득 ✨',
      }));
    } else {
      setPet((prev) => ({
        ...prev,
        happiness: Math.min(100, prev.happiness + 5),
        exp: prev.exp + 5,
        statusMsg: '주변을 깨끗하게 정돈했어요 (+5 EXP) ✨',
      }));
    }
  };

  const toggleSleep = () => {
    playSound('blip');
    setPet((prev) => {
      const nextSleeping = prev.state !== 'sleeping';
      setRoamBubble(nextSleeping ? '쿨쿨... 에너지를 충전할게요 🌙' : '굿모닝! 다시 산책 시작! ☀️');
      return {
        ...prev,
        state: nextSleeping ? 'sleeping' : 'idle',
        statusMsg: nextSleeping
          ? '다마고치가 잠들어 에너지를 회복하고 있어요 🌙'
          : '다마고치가 상쾌하게 깨어났어요 ☀️',
      };
    });
  };

  const forceEvolve = () => {
    playSound('happy');
    const order: PetStage[] = ['egg', 'baby', 'teen', 'adult', 'king'];
    const nextIdx = (order.indexOf(pet.stage) + 1) % order.length;
    const nextStage = order[nextIdx];
    const stageExpMap: Record<PetStage, number> = {
      egg: 0,
      baby: 25,
      teen: 65,
      adult: 125,
      king: 210,
    };
    setRoamBubble(`짜잔! [${nextStage.toUpperCase()}] 단계로 진화했어요 🌟`);
    setPet((prev) => ({
      ...prev,
      stage: nextStage,
      exp: stageExpMap[nextStage],
      statusMsg: `[${nextStage.toUpperCase()}] 단계로 진화했습니다 🌟`,
    }));
  };

  // Minigame 1: Rock Paper Scissors
  const playRPS = (choice: '가위' | '바위' | '보') => {
    const options: ('가위' | '바위' | '보')[] = ['가위', '바위', '보'];
    const petChoice = options[Math.floor(Math.random() * 3)];
    if (choice === petChoice) {
      playSound('blip');
      setRpsResult(`비겼어요! (나: ${choice} vs 타마: ${petChoice}) • +10P 적립`);
      setCoins((c) => c + 10);
      setPet((p) => ({ ...p, exp: p.exp + 8 }));
    } else if (
      (choice === '가위' && petChoice === '보') ||
      (choice === '바위' && petChoice === '가위') ||
      (choice === '보' && petChoice === '바위')
    ) {
      playSound('coin');
      setRpsResult(`이겼어요! 🎉 (나: ${choice} vs 타마: ${petChoice}) • +30P & +20 EXP`);
      setCoins((c) => c + 30);
      setPet((p) => ({ ...p, exp: p.exp + 20, happiness: Math.min(100, p.happiness + 15) }));
    } else {
      playSound('error');
      setRpsResult(`아쉽게 졌어요 (나: ${choice} vs 타마: ${petChoice}) • 참가 보상 +5P`);
      setCoins((c) => c + 5);
      setPet((p) => ({ ...p, exp: p.exp + 5 }));
    }
  };

  // Minigame 2: Star Catch
  const catchStar = () => {
    playSound('coin');
    setStarScore((s) => s + 1);
    setCoins((c) => c + 5);
    setPet((p) => ({ ...p, exp: p.exp + 5 }));
    setStarTarget({
      x: Math.floor(Math.random() * 75) + 12,
      y: Math.floor(Math.random() * 65) + 18,
    });
  };

  // Room Shop Toggle/Buy
  const handleItemAction = (item: RoomItem) => {
    if (ownedItems.includes(item.id)) {
      playSound('blip');
      setEquippedItems((prev) =>
        prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
      );
    } else {
      if (coins < item.price) {
        playSound('error');
        alert('포인트가 부족해요! 오늘의 미션이나 출석 체크, 미니게임으로 포인트를 모아보세요.');
        return;
      }
      playSound('coin');
      setCoins((c) => c - item.price);
      setOwnedItems((prev) => [...prev, item.id]);
      setEquippedItems((prev) => [...prev, item.id]);
    }
  };

  const getSpriteKey = (): keyof typeof SPRITES => {
    if (pet.state === 'dead') return 'dead';
    if (pet.stage === 'adult') return `adult_${pet.variant}` as keyof typeof SPRITES;
    return pet.stage;
  };

  const currentWallpaper = ROOM_WALLPAPERS.find((w) => w.id === roomWall) || ROOM_WALLPAPERS[0];

  const daysInMonth = 30;
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `2026-11-${String(dayNum).padStart(2, '0')}`;
    return { dayNum, dateStr };
  });

  const nextExpThreshold =
    pet.stage === 'egg' ? 20 : pet.stage === 'baby' ? 60 : pet.stage === 'teen' ? 120 : pet.stage === 'adult' ? 200 : 300;

  const formatPomo = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // Toss Theme Dynamic Classes
  const bgCanvas = isDark ? 'bg-[#101013] text-[#f9fafb]' : 'bg-[#f2f4f6] text-[#191f28]';
  const cardSurface = isDark
    ? 'bg-[#17171c] text-[#f9fafb] shadow-[0_8px_30px_rgba(0,0,0,0.35)] rounded-[28px]'
    : 'toss-card text-[#191f28]';
  const subSurface = isDark ? 'bg-[#202027] text-[#e5e8eb]' : 'bg-[#f2f4f6] text-[#333d4b]';
  const mutedText = isDark ? 'text-[#8b95a1]' : 'text-[#8b95a1]';

  return (
    <div
      ref={containerRef}
      className={`min-h-screen w-full flex flex-col justify-between p-4 sm:p-6 lg:px-10 lg:py-6 transition-colors duration-300 select-none relative overflow-hidden ${bgCanvas}`}
    >
      {/* =====================================================================
          FREE-ROAMING TAMAGOTCHI OVERLAY (Walks freely across the entire page!)
         ===================================================================== */}
      <AnimatePresence>
        {isRoaming && (
          <motion.div
            drag
            dragMomentum={false}
            animate={{
              left: `${roamPos.x}%`,
              top: `${roamPos.y}%`,
            }}
            transition={{
              type: 'spring',
              stiffness: 36,
              damping: 14,
            }}
            onClick={() => {
              playSound('happy');
              const reactions = [
                '헤헤, 쓰다듬어 주셔서 기분이 좋아요! 💙 (+5 행복도)',
                '저를 마우스로 드래그해서 원하는 카드 위에 올려둘 수 있어요 🐾',
                '할 일을 체크하면 토스 포인트처럼 코인이 쌓여요! 💸',
                '산책하는 거 너무 신나요! 🎵',
              ];
              setRoamBubble(reactions[Math.floor(Math.random() * reactions.length)]);
              setPet((p) => ({ ...p, happiness: Math.min(100, p.happiness + 5), exp: p.exp + 2 }));
            }}
            className="fixed z-40 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing flex flex-col items-center group"
            style={{ touchAction: 'none' }}
          >
            {/* Toss-style Floating Speech Pill */}
            <motion.div
              key={roamBubble}
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="mb-2.5 px-3.5 py-2 rounded-2xl bg-[#191f28]/95 text-white text-xs font-bold shadow-[0_8px_24px_rgba(0,0,0,0.18)] whitespace-nowrap flex items-center gap-2 backdrop-blur-md"
            >
              <span className="w-2 h-2 rounded-full bg-[#3182f6] animate-ping" />
              <span>{roamBubble}</span>
              <span className="text-[10px] bg-[#3182f6] text-white px-1.5 py-0.5 rounded-md font-extrabold">
                {pet.stage.toUpperCase()}
              </span>
            </motion.div>

            {/* Roaming Character Body */}
            <div className="relative flex items-center justify-center p-2">
              <div className="absolute bottom-0.5 w-14 h-3.5 bg-black/15 rounded-full blur-[3px]" />

              {pet.state === 'sleeping' && (
                <div className="absolute -top-3 -right-4 font-pixel text-[10px] text-[#3182f6] animate-pulse">
                  Zz
                </div>
              )}
              {pet.state === 'eating' && (
                <div className="absolute -top-4 -right-4 text-base animate-bounce">🍔</div>
              )}

              <motion.div
                animate={
                  pet.state === 'sleeping'
                    ? { y: [0, 2, 0] }
                    : { y: [0, -9, 0], rotate: [0, -3, 3, 0] }
                }
                transition={{ repeat: Infinity, duration: pet.state === 'sleeping' ? 2.5 : 1.15 }}
                className="relative z-10"
              >
                <PixelArt
                  spriteKey={getSpriteKey()}
                  isBlinking={pet.state !== 'sleeping'}
                  scale={1.15}
                  flipX={facingLeft}
                />
              </motion.div>
            </div>

            {/* Hover Mini Quick-Action Pill under Roaming Pet */}
            <div className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center gap-1 bg-white text-[#191f28] px-2.5 py-1 rounded-full shadow-lg text-[11px] font-bold">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  feedPet();
                }}
                className="hover:bg-[#e8f3ff] hover:text-[#3182f6] px-2 py-0.5 rounded-full cursor-pointer transition-colors"
              >
                🍔 간식
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playWithPet();
                }}
                className="hover:bg-[#e8f3ff] hover:text-[#3182f6] px-2 py-0.5 rounded-full cursor-pointer transition-colors"
              >
                🎮 게임
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSound('blip');
                  setIsRoaming(false);
                }}
                className="hover:bg-[#f2f4f6] px-2 py-0.5 rounded-full cursor-pointer text-[#8b95a1]"
              >
                🏠 독으로
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          TOP NAVIGATION BAR (Toss Super-App Style Header)
         ===================================================================== */}
      <header className="max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 relative z-20">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[14px] bg-[#3182f6] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(49,130,246,0.3)] font-extrabold text-lg">
            T
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-[18px] tracking-tight">타마고치 홈</h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#e8f3ff] text-[#3182f6]">
                자유 산책 모드
              </span>
            </div>
            <p className={`text-xs font-medium ${mutedText}`}>
              11월 30일 월요일 · {nowTime.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        {/* Right: Roam Switch + Pomodoro Focus + Toss Point Badge + Quick Feature Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Roam Mode Switch */}
          <div className={`flex items-center p-1 rounded-2xl ${subSurface}`}>
            <button
              onClick={() => {
                playSound('happy');
                setIsRoaming(true);
                const spot = ROAM_LANDMARKS[Math.floor(Math.random() * ROAM_LANDMARKS.length)];
                setRoamPos({ x: spot.x, y: spot.y });
                setRoamBubble(spot.msg);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isRoaming
                  ? 'bg-[#3182f6] text-white shadow-xs'
                  : `${mutedText} hover:text-[#191f28]`
              }`}
            >
              <Footprints size={13} />
              <span>페이지 산책</span>
            </button>
            <button
              onClick={() => {
                playSound('blip');
                setIsRoaming(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                !isRoaming
                  ? 'bg-white text-[#191f28] shadow-xs'
                  : `${mutedText} hover:text-[#191f28]`
              }`}
            >
              <Home size={13} />
              <span>방 고정</span>
            </button>
          </div>

          {/* Pomodoro Focus Timer Pill */}
          <div className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold ${cardSurface}`}>
            <Timer size={14} className="text-[#3182f6]" />
            <span className="font-mono text-xs font-extrabold">{formatPomo(pomoSeconds)}</span>
            <button
              onClick={() => {
                playSound('blip');
                setPomoRunning(!pomoRunning);
              }}
              className="p-1 rounded-lg bg-[#e8f3ff] text-[#3182f6] hover:bg-[#d0e5ff] cursor-pointer"
              title={pomoRunning ? '일시정지' : '25분 집중 시작'}
            >
              {pomoRunning ? <Pause size={11} /> : <Play size={11} />}
            </button>
            <button
              onClick={() => {
                playSound('blip');
                setPomoRunning(false);
                setPomoSeconds(25 * 60);
              }}
              className={`p-1 rounded-lg ${mutedText} hover:opacity-100 cursor-pointer`}
              title="타이머 초기화"
            >
              <RotateCcw size={11} />
            </button>
          </div>

          {/* Toss Point Style Coin Balance */}
          <div className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold ${cardSurface}`}>
            <div className="w-4 h-4 rounded-full bg-[#3182f6] text-white flex items-center justify-center text-[10px] font-black">
              P
            </div>
            <span>{coins.toLocaleString()}원</span>
          </div>

          {/* Daily Attendance Check-in CTA */}
          <button
            onClick={handleAttendance}
            disabled={attendedDates.includes(todayStr)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              attendedDates.includes(todayStr)
                ? `${subSurface} ${mutedText} cursor-default`
                : 'bg-[#3182f6] hover:bg-[#1b64da] text-white shadow-[0_4px_14px_rgba(49,130,246,0.3)] active:scale-95'
            }`}
          >
            <Flame size={14} />
            <span>
              {attendedDates.includes(todayStr) ? `${attendedDates.length}일 연속 출석` : '출석체크 +50원'}
            </span>
          </button>

          {/* Feature Modals */}
          <button
            onClick={() => {
              playSound('blip');
              setActiveModal('room');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold cursor-pointer toss-card-interactive ${cardSurface}`}
          >
            <Palette size={14} className="text-[#3182f6]" />
            <span>방 꾸미기</span>
          </button>

          <button
            onClick={() => {
              playSound('blip');
              setActiveModal('minigame');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold cursor-pointer toss-card-interactive ${cardSurface}`}
          >
            <Gamepad2 size={14} className="text-[#3182f6]" />
            <span>미니게임</span>
          </button>

          <button
            onClick={() => {
              playSound('blip');
              setActiveModal('evolution');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold cursor-pointer toss-card-interactive ${cardSurface}`}
          >
            <Trophy size={14} className="text-[#f59e0b]" />
            <span>진화도감</span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          MAIN WORKSPACE GRID (Toss Bento Card Layout)
         ===================================================================== */}
      <main className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 my-auto py-1 relative z-10">
        {/* LEFT SECTION (7 cols): Search Bar Card + 6 Shortcuts Grid */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-5">
          {/* Search Engine Card */}
          <div className={`p-6 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h2 className="text-[16px] font-extrabold tracking-tight">어디로 바로 연결할까요?</h2>
                <p className={`text-xs font-medium mt-0.5 ${mutedText}`}>
                  선호하는 검색엔진이 자동 저장되며, 검색 시 다마고치가 +5 EXP를 얻어요
                </p>
              </div>

              {/* Toss Segmented Engine Pills */}
              <div className={`flex items-center p-1 rounded-xl ${subSurface}`}>
                {(Object.keys(SEARCH_ENGINES) as Array<keyof typeof SEARCH_ENGINES>).map((key) => {
                  const active = engine === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        playSound('blip');
                        setEngine(key);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-[#191f28] shadow-2xs'
                          : `${mutedText} hover:text-[#191f28]`
                      }`}
                    >
                      {SEARCH_ENGINES[key].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSearch}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition-all focus-within:ring-2 focus-within:ring-[#3182f6] ${subSurface}`}
            >
              <div className="relative flex items-center">
                <select
                  value={engine}
                  onChange={(e) => {
                    playSound('blip');
                    setEngine(e.target.value as keyof typeof SEARCH_ENGINES);
                  }}
                  aria-label="검색엔진 선택"
                  className={`appearance-none font-extrabold text-xs sm:text-sm pl-3 pr-7 py-1.5 rounded-xl cursor-pointer focus:outline-none ${SEARCH_ENGINES[engine].chipBg}`}
                >
                  <option value="G">G · Google</option>
                  <option value="N">N · Naver</option>
                  <option value="Y">Y · Yahoo</option>
                  <option value="D">D · DuckDuckGo</option>
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 opacity-60" />
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={SEARCH_ENGINES[engine].placeholder}
                className="flex-1 bg-transparent text-sm sm:text-[15px] font-semibold focus:outline-none placeholder:text-[#8b95a1] select-text"
              />

              <button
                type="submit"
                className="bg-[#3182f6] hover:bg-[#1b64da] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Search size={15} />
                <span>검색</span>
              </button>
            </form>
          </div>

          {/* 3x2 Shortcuts Grid (Toss Squircle Icon Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 flex-1">
            {shortcuts.map((item, idx) => {
              const isConfigured = Boolean(item.title && item.url);
              const cardX = 16 + (idx % 3) * 17;
              const cardY = idx < 3 ? 45 : 68;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    playSound('blip');
                    if (isConfigured) {
                      window.open(item.url, '_blank', 'noopener,noreferrer');
                    } else {
                      setEditingShortcut(item);
                    }
                  }}
                  className={`group relative p-5 flex flex-col justify-between min-h-[140px] cursor-pointer toss-card-interactive ${cardSurface}`}
                >
                  <div className="flex items-start justify-between">
                    {/* Toss-style soft tinted squircle icon */}
                    <div
                      className={`w-12 h-12 rounded-[18px] flex items-center justify-center text-2xl transition-transform group-hover:scale-105 ${
                        isDark ? 'bg-[#202027]' : item.badgeColor || 'bg-[#f2f4f6]'
                      }`}
                    >
                      {isConfigured ? item.icon || '🔗' : <Plus size={22} className="text-[#3182f6]" />}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Call Tamagotchi to this card */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          movePetToSpot(
                            cardX,
                            cardY,
                            isConfigured
                              ? `${item.title} 카드 위로 점프했어요! 🐾`
                              : '여기에 자주 쓰는 사이트를 등록해 보세요 💙'
                          );
                        }}
                        className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-xl text-xs transition-opacity hover:bg-[#e8f3ff] hover:text-[#3182f6] ${subSurface}`}
                        title="다마고치 여기로 부르기"
                      >
                        <MapPin size={13} />
                      </button>

                      {/* Edit Shortcut */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('blip');
                          setEditingShortcut(item);
                        }}
                        className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-xl text-xs transition-opacity ${subSurface}`}
                        title="바로가기 편집"
                      >
                        <Settings2 size={13} />
                      </button>

                      <ChevronRight
                        size={16}
                        className="text-[#b0b8c1] group-hover:text-[#3182f6] group-hover:translate-x-0.5 transition-all"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    {isConfigured ? (
                      <>
                        <div className="font-extrabold text-[15px] tracking-tight line-clamp-1">
                          {item.title}
                        </div>
                        <div className={`text-xs font-medium truncate mt-0.5 ${mutedText}`}>
                          {item.subtitle || item.url.replace(/^https?:\/\//, '')}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-extrabold text-[15px] text-[#3182f6]">바로가기 등록</div>
                        <div className={`text-xs font-medium mt-0.5 ${mutedText}`}>클릭해서 새 링크 연결</div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT SECTION (5 cols): Mission Checklist / Memo Card + Calendar & Schedule Card */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Card 1: Toss Mission Checklist & Quick Memo */}
          <div className={`p-6 flex flex-col h-60 ${cardSurface}`}>
            <div className="flex items-center justify-between mb-3.5">
              {/* Segmented Control */}
              <div className={`flex items-center p-1 rounded-xl ${subSurface}`}>
                <button
                  type="button"
                  onClick={() => {
                    playSound('blip');
                    setNoteTab('todo');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    noteTab === 'todo'
                      ? 'bg-white text-[#191f28] shadow-2xs'
                      : `${mutedText} hover:text-[#191f28]`
                  }`}
                >
                  오늘의 할 일 {todos.filter((t) => t.done).length}/{todos.length}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('blip');
                    setNoteTab('memo');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    noteTab === 'memo'
                      ? 'bg-white text-[#191f28] shadow-2xs'
                      : `${mutedText} hover:text-[#191f28]`
                  }`}
                >
                  메모장
                </button>
              </div>

              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e8f3ff] text-[#3182f6]">
                완료 시 포인트 적립
              </span>
            </div>

            {noteTab === 'todo' ? (
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
                  {todos.map((todo) => (
                    <div
                      key={todo.id}
                      onClick={() => handleToggleTodo(todo.id)}
                      className={`group flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold cursor-pointer transition-all ${subSurface} ${
                        todo.done ? 'opacity-50' : 'hover:bg-[#e8f3ff]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className={`w-4.5 h-4.5 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                            todo.done ? 'bg-[#3182f6] text-white' : 'border-2 border-[#b0b8c1]'
                          }`}
                        >
                          {todo.done && <Check size={11} strokeWidth={3} />}
                        </div>
                        <span className={`truncate ${todo.done ? 'line-through' : ''}`}>{todo.text}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-extrabold text-[#3182f6] bg-[#e8f3ff] px-2 py-0.5 rounded-full">
                          +{todo.reward}원
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTodo(todo.id);
                          }}
                          className="opacity-0 group-hover:opacity-70 hover:!opacity-100 hover:text-rose-500"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddTodo} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={newTodoText}
                    onChange={(e) => setNewTodoText(e.target.value)}
                    placeholder="새로운 할 일을 입력하세요"
                    className={`flex-1 rounded-xl px-3.5 py-2 text-xs font-medium focus:outline-none select-text ${subSurface}`}
                  />
                  <button
                    type="submit"
                    className="bg-[#3182f6] hover:bg-[#1b64da] text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    추가
                  </button>
                </form>
              </div>
            ) : (
              <textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="자유롭게 메모를 남겨보세요 (자동 저장)..."
                className={`w-full flex-1 resize-none rounded-2xl p-3.5 text-xs font-medium leading-relaxed focus:outline-none select-text ${subSurface}`}
              />
            )}
          </div>

          {/* Card 2: Toss Calendar & Schedule Widget */}
          <div className={`p-6 flex flex-col flex-1 ${cardSurface}`}>
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h3 className="font-extrabold text-[15px] tracking-tight">캘린더 · 일정</h3>
                <p className={`text-xs font-medium ${mutedText}`}>
                  이번 달 {attendedDates.length}일 출석 완료
                </p>
              </div>
              <span className="text-xs font-extrabold text-[#3182f6] bg-[#e8f3ff] px-3 py-1 rounded-full">
                2026년 11월
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch flex-1">
              {/* Calendar Days (7 cols) */}
              <div className="sm:col-span-7 flex flex-col justify-between">
                <div>
                  <div className={`grid grid-cols-7 gap-1 text-center text-[10px] font-bold mb-1.5 ${mutedText}`}>
                    <span className="text-rose-500">일</span>
                    <span>월</span>
                    <span>화</span>
                    <span>수</span>
                    <span>목</span>
                    <span>금</span>
                    <span className="text-[#3182f6]">토</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map(({ dayNum, dateStr }) => {
                      const isAttended = attendedDates.includes(dateStr);
                      const isSelected = selectedDate === dateStr;
                      const hasEvents = (schedules[dateStr] || []).length > 0;
                      return (
                        <button
                          key={dateStr}
                          onClick={() => {
                            playSound('blip');
                            setSelectedDate(dateStr);
                          }}
                          className={`h-7 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#3182f6] text-white shadow-xs'
                              : isAttended
                              ? 'bg-[#e8f3ff] text-[#3182f6]'
                              : 'hover:bg-black/5'
                          }`}
                        >
                          <span>{dayNum}</span>
                          <div className="flex gap-0.5 absolute bottom-0.5">
                            {isAttended && (
                              <span
                                className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-[#3182f6]'}`}
                              />
                            )}
                            {hasEvents && (
                              <span
                                className={`w-1 h-1 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-amber-500'}`}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Selected Date Schedules (5 cols) */}
              <div className={`sm:col-span-5 rounded-2xl p-3.5 flex flex-col justify-between ${subSurface}`}>
                <div>
                  <div className="flex items-center justify-between text-xs font-extrabold mb-2">
                    <span>{selectedDate.slice(5)} 일정</span>
                    <span className="text-[11px] text-[#3182f6]">
                      {(schedules[selectedDate] || []).length}개
                    </span>
                  </div>

                  <div className="space-y-1.5 overflow-y-auto max-h-24 pr-0.5">
                    {(schedules[selectedDate] || []).length === 0 ? (
                      <div className={`text-[11px] py-5 text-center ${mutedText}`}>일정이 없어요</div>
                    ) : (
                      (schedules[selectedDate] || []).map((ev, idx) => (
                        <div
                          key={idx}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-between gap-1 ${
                            isDark ? 'bg-[#17171c]' : 'bg-white shadow-2xs'
                          }`}
                        >
                          <span className="truncate">{ev}</span>
                          <button
                            onClick={() => handleRemoveSchedule(selectedDate, idx)}
                            className="opacity-40 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <form onSubmit={handleAddSchedule} className="mt-2 flex gap-1">
                  <input
                    type="text"
                    value={newScheduleText}
                    onChange={(e) => setNewScheduleText(e.target.value)}
                    placeholder="일정 추가"
                    className={`w-full rounded-xl px-2.5 py-1.5 text-[11px] font-medium focus:outline-none select-text ${
                      isDark ? 'bg-[#17171c] text-white' : 'bg-white text-[#191f28]'
                    }`}
                  />
                  <button
                    type="submit"
                    className="bg-[#3182f6] hover:bg-[#1b64da] text-white px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    +
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* =====================================================================
          BOTTOM TAMAGOTCHI DOCK (Toss Clean Floating Bar)
          Left: Tamagotchi Room & Live Gauges | Right: 4 Action Buttons
         ===================================================================== */}
      <footer className="max-w-7xl w-full mx-auto pt-3 relative z-20">
        <div
          className={`p-4 sm:px-6 sm:py-4 flex flex-col md:flex-row items-center justify-between gap-4 ${cardSurface}`}
        >
          {/* Bottom-Left: Tamagotchi Home Room + Live Gauges */}
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            {/* Soft Toss-Tinted Pet Room Box */}
            <div
              onClick={() => {
                playSound('blip');
                if (isRoaming) {
                  const spot = ROAM_LANDMARKS[Math.floor(Math.random() * ROAM_LANDMARKS.length)];
                  movePetToSpot(spot.x, spot.y, spot.msg);
                } else {
                  setIsRoaming(true);
                  setRoamBubble('다시 페이지 산책을 시작해요! 🐾');
                }
              }}
              title={isRoaming ? '클릭하여 다른 위치로 산책 보내기' : '클릭하여 페이지 자유 산책 시작'}
              className={`w-44 h-24 ${currentWallpaper.bg} border-2 ${currentWallpaper.border} rounded-[22px] relative flex items-center justify-center overflow-hidden cursor-pointer shrink-0 group transition-transform hover:scale-[1.02]`}
            >
              {/* Equipped Room Furniture */}
              {ROOM_SHOP_ITEMS.filter((item) => equippedItems.includes(item.id)).map((item) => (
                <div
                  key={item.id}
                  className={`absolute ${item.position} text-sm select-none pointer-events-none`}
                >
                  {item.emoji}
                </div>
              ))}

              {/* Show Pet inside room if docked, or Roam Status if roaming */}
              {!isRoaming ? (
                <motion.div
                  animate={pet.state === 'sleeping' ? { y: [0, 2, 0] } : { y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 1.8 }}
                  className="relative z-10"
                >
                  <PixelArt spriteKey={getSpriteKey()} isBlinking={pet.state !== 'sleeping'} scale={0.95} />
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center text-[#191f28] px-2 text-center z-10">
                  <div className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center mb-1 shadow-2xs">
                    <Compass size={15} className="animate-spin text-[#3182f6]" style={{ animationDuration: '5s' }} />
                  </div>
                  <span className="font-extrabold text-[11px] leading-tight text-[#3182f6]">화면 산책 중</span>
                  <span className="text-[9px] text-[#4e5968] mt-0.5">클릭하면 다른 카드로 이동</span>
                </div>
              )}

              {/* Stage Badge */}
              <div className="absolute top-1.5 left-2 font-extrabold text-[9px] bg-[#191f28]/80 text-white px-2 py-0.5 rounded-full">
                {pet.stage.toUpperCase()}
              </div>
            </div>

            {/* Pet Info, Roam Controls & 3 Stat Gauges */}
            <div className="flex flex-col gap-2.5 w-full sm:w-auto min-w-[280px] lg:min-w-[420px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-[16px] tracking-tight">{pet.name}</span>
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#e8f3ff] text-[#3182f6]">
                    LV.{pet.stage.toUpperCase()} · EXP {pet.exp}/{nextExpThreshold}
                  </span>
                </div>

                {/* Quick Roam Action Pills */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const spot = ROAM_LANDMARKS[Math.floor(Math.random() * ROAM_LANDMARKS.length)];
                      movePetToSpot(spot.x, spot.y, `${spot.name}(으)로 이동했어요! 🐾`);
                    }}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-colors ${subSurface} hover:bg-[#e8f3ff] hover:text-[#3182f6]`}
                  >
                    <Compass size={12} className="text-[#3182f6]" />
                    <span>산책 위치 바꾸기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('blip');
                      setIsRoaming(!isRoaming);
                    }}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer transition-colors ${subSurface}`}
                  >
                    {isRoaming ? '🏠 방으로 부르기' : '🐾 다시 산책하기'}
                  </button>
                </div>
              </div>

              {/* 3 Stat Gauges */}
              <div className="grid grid-cols-3 gap-4 text-xs">
                <TossGauge label="포만감" value={pet.fullness} color="bg-[#3182f6]" />
                <TossGauge label="행복도" value={pet.happiness} color="bg-[#00c73c]" />
                <TossGauge label="에너지" value={pet.energy} color="bg-[#f59e0b]" />
              </div>
            </div>
          </div>

          {/* Bottom-Right: 4 Action Buttons (FEED, PLAY, CLEAN, SLEEP) in Toss Soft Squircle Style */}
          <div className={`flex items-center gap-2.5 sm:gap-3.5 p-2.5 rounded-[24px] ${subSurface}`}>
            <TossActionBtn
              onClick={feedPet}
              icon={<Utensils size={18} className="text-[#3182f6]" />}
              label="FEED"
              kor="간식주기"
              isDark={isDark}
            />
            <TossActionBtn
              onClick={playWithPet}
              icon={<Gamepad2 size={18} className="text-[#00c73c]" />}
              label="PLAY"
              kor="놀아주기"
              isDark={isDark}
            />
            <TossActionBtn
              onClick={cleanPet}
              icon={<Sparkles size={18} className="text-[#f59e0b]" />}
              label="CLEAN"
              kor="청소하기"
              badge={pet.poops > 0 ? pet.poops : undefined}
              isDark={isDark}
            />
            <TossActionBtn
              onClick={toggleSleep}
              icon={
                pet.state === 'sleeping' ? (
                  <Sun size={18} className="text-[#f59e0b]" />
                ) : (
                  <Moon size={18} className="text-[#7c3aed]" />
                )
              }
              label={pet.state === 'sleeping' ? 'WAKE' : 'SLEEP'}
              kor={pet.state === 'sleeping' ? '깨우기' : '재우기'}
              isDark={isDark}
            />
          </div>
        </div>
      </footer>

      {/* MODAL 1: Shortcut Registration / Edit */}
      <AnimatePresence>
        {editingShortcut && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-[#191f28] rounded-[28px] p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-extrabold text-lg">바로가기 설정</h3>
                <button
                  onClick={() => setEditingShortcut(null)}
                  className="p-1.5 rounded-full text-[#8b95a1] hover:bg-[#f2f4f6]"
                >
                  <X size={18} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  playSound('happy');
                  let formattedUrl = editingShortcut.url.trim();
                  if (formattedUrl && !/^https?:\/\//i.test(formattedUrl)) {
                    formattedUrl = 'https://' + formattedUrl;
                  }
                  setShortcuts((prev) =>
                    prev.map((s) => (s.id === editingShortcut.id ? { ...editingShortcut, url: formattedUrl } : s))
                  );
                  setEditingShortcut(null);
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="block text-xs font-bold text-[#4e5968] mb-1">아이콘 (이모지)</label>
                  <input
                    type="text"
                    value={editingShortcut.icon}
                    onChange={(e) => setEditingShortcut({ ...editingShortcut, icon: e.target.value })}
                    placeholder="예: 🎓, 🐙, ▶️"
                    className="w-full bg-[#f2f4f6] rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3182f6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4e5968] mb-1">사이트 이름</label>
                  <input
                    type="text"
                    required
                    value={editingShortcut.title}
                    onChange={(e) => setEditingShortcut({ ...editingShortcut, title: e.target.value })}
                    placeholder="예: GitHub, 학사 포털, Notion"
                    className="w-full bg-[#f2f4f6] rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3182f6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4e5968] mb-1">설명 (선택)</label>
                  <input
                    type="text"
                    value={editingShortcut.subtitle}
                    onChange={(e) => setEditingShortcut({ ...editingShortcut, subtitle: e.target.value })}
                    placeholder="예: 오픈소스 저장소"
                    className="w-full bg-[#f2f4f6] rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3182f6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4e5968] mb-1">이동할 URL</label>
                  <input
                    type="text"
                    required
                    value={editingShortcut.url}
                    onChange={(e) => setEditingShortcut({ ...editingShortcut, url: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-[#f2f4f6] rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3182f6]"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('blip');
                      setShortcuts((prev) =>
                        prev.map((s) =>
                          s.id === editingShortcut.id
                            ? {
                                id: s.id,
                                title: '',
                                subtitle: '자주 쓰는 링크 연결',
                                url: '',
                                icon: '➕',
                                badgeColor: 'bg-[#f2f4f6]',
                              }
                            : s
                        )
                      );
                      setEditingShortcut(null);
                    }}
                    className="px-4 py-3 rounded-2xl bg-[#f2f4f6] hover:bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
                  >
                    초기화
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-2xl bg-[#3182f6] hover:bg-[#1b64da] text-white text-sm font-bold cursor-pointer"
                  >
                    저장하기
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: Minigame Center */}
      <AnimatePresence>
        {activeModal === 'minigame' && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-[#191f28] rounded-[28px] p-6 max-w-lg w-full shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-lg">미니게임하고 포인트 받기</h3>
                  <p className="text-xs text-[#8b95a1] mt-0.5">모은 포인트로 다마고치 방을 꾸밀 수 있어요</p>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="p-1.5 rounded-full text-[#8b95a1] hover:bg-[#f2f4f6]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Game 1: RPS */}
                <div className="bg-[#f2f4f6] rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-extrabold text-sm">✊✌️🖐️ 가위바위보 대결</span>
                    <span className="text-[11px] font-bold text-[#3182f6] bg-[#e8f3ff] px-2.5 py-0.5 rounded-full">
                      승리 시 +30원 · +20 EXP
                    </span>
                  </div>
                  <p className="text-xs text-[#4e5968] mb-3">다마고치를 이기면 즉시 포인트가 적립돼요</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['가위', '바위', '보'] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => playRPS(g)}
                        className="bg-white hover:bg-[#e8f3ff] py-3 rounded-2xl font-extrabold text-sm shadow-2xs transition-all active:scale-95 cursor-pointer"
                      >
                        {g === '가위' ? '✌️ 가위' : g === '바위' ? '✊ 바위' : '🖐️ 보'}
                      </button>
                    ))}
                  </div>
                  {rpsResult && (
                    <div className="mt-3 text-center text-xs font-bold text-[#3182f6] bg-white py-2.5 rounded-xl">
                      {rpsResult}
                    </div>
                  )}
                </div>

                {/* Game 2: Star Catch */}
                <div className="bg-[#f2f4f6] rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-extrabold text-sm">⭐ 별똥별 터치하기</div>
                      <p className="text-xs text-[#4e5968]">별을 터치할 때마다 +5원 & +5 EXP 즉시 적립</p>
                    </div>
                    <button
                      onClick={() => {
                        setIsStarPlaying(!isStarPlaying);
                        setStarScore(0);
                      }}
                      className="bg-[#3182f6] hover:bg-[#1b64da] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                    >
                      {isStarPlaying ? '그만하기' : '시작하기'}
                    </button>
                  </div>

                  {isStarPlaying && (
                    <div className="relative h-36 bg-[#191f28] rounded-2xl overflow-hidden mt-2">
                      <div className="absolute top-2.5 left-3 text-white text-xs font-bold">
                        잡은 별 <strong className="text-[#3182f6]">{starScore}개</strong> (+{starScore * 5}원)
                      </div>
                      <button
                        onClick={catchStar}
                        style={{ left: `${starTarget.x}%`, top: `${starTarget.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 text-2xl hover:scale-125 transition-transform cursor-pointer"
                      >
                        🌟
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: Room Customization & Theme Studio */}
      <AnimatePresence>
        {activeModal === 'room' && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-[#191f28] rounded-[28px] p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-extrabold text-lg">방 꾸미기 · 화면 모드</h3>
                  <p className="text-xs text-[#8b95a1] mt-0.5">보유 포인트로 다마고치 방을 꾸며보세요</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#e8f3ff] text-[#3182f6] text-xs font-extrabold px-3 py-1 rounded-full">
                    {coins.toLocaleString()}원
                  </span>
                  <button
                    onClick={() => setActiveModal(null)}
                    className="p-1.5 rounded-full text-[#8b95a1] hover:bg-[#f2f4f6]"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Light / Dark Mode Switch */}
              <div className="mb-5">
                <div className="text-xs font-extrabold text-[#4e5968] mb-2">화면 테마 모드</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      playSound('blip');
                      setIsDark(false);
                    }}
                    className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                      !isDark ? 'border-[#3182f6] bg-[#e8f3ff]/40' : 'border-[#e5e8eb]'
                    }`}
                  >
                    <div className="font-extrabold text-xs">토스 라이트 모드</div>
                    <div className="text-[11px] text-[#8b95a1] mt-0.5">깔끔한 #F2F4F6 & 화이트 카드</div>
                  </button>
                  <button
                    onClick={() => {
                      playSound('blip');
                      setIsDark(true);
                    }}
                    className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                      isDark ? 'border-[#3182f6] bg-[#e8f3ff]/40' : 'border-[#e5e8eb]'
                    }`}
                  >
                    <div className="font-extrabold text-xs">토스 다크 모드</div>
                    <div className="text-[11px] text-[#8b95a1] mt-0.5">눈이 편안한 딥 다크 테마</div>
                  </button>
                </div>
              </div>

              {/* Furniture Items */}
              <div className="mb-5">
                <div className="text-xs font-extrabold text-[#4e5968] mb-2">인테리어 소품 상점</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ROOM_SHOP_ITEMS.map((item) => {
                    const isOwned = ownedItems.includes(item.id);
                    const isEquipped = equippedItems.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleItemAction(item)}
                        className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                          isEquipped
                            ? 'border-[#3182f6] bg-[#e8f3ff]/40'
                            : isOwned
                            ? 'border-transparent bg-[#f2f4f6]'
                            : 'border-[#e5e8eb] hover:border-[#3182f6]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-2xl">{item.emoji}</span>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              isEquipped
                                ? 'bg-[#3182f6] text-white'
                                : isOwned
                                ? 'bg-white text-[#4e5968]'
                                : 'bg-[#e8f3ff] text-[#3182f6]'
                            }`}
                          >
                            {isEquipped ? '배치중' : isOwned ? '보유중' : `${item.price}원`}
                          </span>
                        </div>
                        <div className="font-bold text-xs mt-2">{item.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Room Wallpaper */}
              <div>
                <div className="text-xs font-extrabold text-[#4e5968] mb-2">다마고치 방 배경색</div>
                <div className="grid grid-cols-2 gap-2">
                  {ROOM_WALLPAPERS.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        playSound('blip');
                        setRoomWall(w.id);
                      }}
                      className={`p-3 rounded-2xl border-2 text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                        roomWall === w.id ? 'border-[#3182f6] bg-[#e8f3ff]/30' : 'border-[#e5e8eb]'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full ${w.bg} border ${w.border}`} />
                      <span>{w.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: Character Evolution Guide */}
      <AnimatePresence>
        {activeModal === 'evolution' && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-[#191f28] rounded-[28px] p-6 max-w-lg w-full shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-lg">5단계 캐릭터 진화 도감</h3>
                  <p className="text-xs text-[#8b95a1] mt-0.5">
                    검색, 출석, 할 일 완료로 경험치가 쌓이면 진화해요 (현재 {pet.exp} EXP)
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="p-1.5 rounded-full text-[#8b95a1] hover:bg-[#f2f4f6]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2 my-4">
                {(
                  [
                    { stage: 'egg', label: '알', req: '0 EXP', sprite: 'egg' },
                    { stage: 'baby', label: '베이비', req: '20 EXP', sprite: 'baby' },
                    { stage: 'teen', label: '틴', req: '60 EXP', sprite: 'teen' },
                    { stage: 'adult', label: '성체', req: '120 EXP', sprite: 'adult_good' },
                    { stage: 'king', label: '킹', req: '200 EXP', sprite: 'king' },
                  ] as const
                ).map((s) => {
                  const active = pet.stage === s.stage;
                  return (
                    <div
                      key={s.stage}
                      onClick={() => {
                        playSound('happy');
                        setPet((p) => ({ ...p, stage: s.stage }));
                        setRoamBubble(`${s.label} 단계 모습으로 변신했어요! ✨`);
                      }}
                      className={`p-2.5 rounded-2xl border-2 flex flex-col items-center text-center cursor-pointer transition-all ${
                        active
                          ? 'border-[#3182f6] bg-[#e8f3ff]/50 scale-105'
                          : 'border-transparent bg-[#f2f4f6] hover:border-[#d1d6db]'
                      }`}
                    >
                      <div className="h-14 flex items-center justify-center">
                        <PixelArt spriteKey={s.sprite} scale={0.75} />
                      </div>
                      <div className="font-extrabold text-xs mt-1">{s.label}</div>
                      <div className="text-[10px] text-[#8b95a1] font-bold">{s.req}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between bg-[#f2f4f6] px-4 py-3.5 rounded-2xl">
                <span className="text-xs font-bold text-[#4e5968]">발표 · 시연용 즉시 진화 테스트</span>
                <button
                  onClick={forceEvolve}
                  className="bg-[#3182f6] hover:bg-[#1b64da] text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer transition-colors"
                >
                  다음 단계로 진화하기
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

const TossGauge = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between font-bold text-xs">
      <span className="text-[#8b95a1]">{label}</span>
      <span>{Math.round(value)}%</span>
    </div>
    <div className="h-2 bg-[#e5e8eb]/70 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all duration-300`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

const TossActionBtn = ({
  onClick,
  icon,
  label,
  kor,
  badge,
  isDark,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  kor: string;
  badge?: number;
  isDark?: boolean;
}) => (
  <button
    onClick={onClick}
    className={`relative flex flex-col items-center justify-center w-16 h-16 rounded-[18px] transition-all active:scale-92 cursor-pointer ${
      isDark ? 'bg-[#17171c] hover:bg-[#282832]' : 'bg-white hover:bg-[#e8f3ff]/60 shadow-2xs'
    }`}
  >
    {icon}
    <span className="text-[11px] font-extrabold mt-1 tracking-tight">{kor}</span>
    <span className="text-[8px] font-bold text-[#8b95a1] leading-none">{label}</span>
    {badge !== undefined && (
      <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-xs">
        {badge}
      </span>
    )}
  </button>
);
