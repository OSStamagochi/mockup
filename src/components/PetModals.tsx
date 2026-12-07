import React, { useState } from 'react';
import { X, Sprout, Lamp, Frame, Clock, BookOpen, Layers, Star } from 'lucide-react';
import { PetActionState, PetData, PetForm, PetStage, RoomDecorItem } from '../types';
import { AFFINITY_STAGES, PET_FORMS, PixelPet } from './PixelPet';

export const ROOM_DECOR_CATALOG: RoomDecorItem[] = [
  { id: 'plant', name: '실내 화분', price: 30, category: 'plant' },
  { id: 'lamp', name: '스탠드 조명', price: 45, category: 'lamp' },
  { id: 'frame', name: '벽면 액자', price: 40, category: 'frame' },
  { id: 'clock', name: '미니 벽시계', price: 50, category: 'clock' },
  { id: 'books', name: '미니 책장', price: 60, category: 'books' },
  { id: 'rug', name: '패브릭 러그', price: 75, category: 'rug' },
];

export const ROOM_PALETTES = [
  { id: 'sage', name: '세이지 그린', bg: 'bg-[#e7efe8]', border: 'border-[#c8dacb]', text: 'text-[#2c4a35]' },
  { id: 'slate', name: '소프트 블루', bg: 'bg-[#e8f0fe]', border: 'border-[#c6dafc]', text: 'text-[#1e3a6d]' },
  { id: 'sand', name: '웜 샌드', bg: 'bg-[#f4efe6]', border: 'border-[#e2d8c5]', text: 'text-[#544734]' },
  { id: 'mono', name: '모노 그레이', bg: 'bg-[#eceef1]', border: 'border-[#d4d8df]', text: 'text-[#374151]' },
];

export function renderDecorIcon(category: RoomDecorItem['category'], size = 16) {
  switch (category) {
    case 'plant':
      return <Sprout size={size} className="text-emerald-600" />;
    case 'lamp':
      return <Lamp size={size} className="text-amber-600" />;
    case 'frame':
      return <Frame size={size} className="text-blue-600" />;
    case 'clock':
      return <Clock size={size} className="text-zinc-600" />;
    case 'books':
      return <BookOpen size={size} className="text-indigo-600" />;
    case 'rug':
      return <Layers size={size} className="text-rose-500" />;
  }
}

interface PetModalsProps {
  activeModal: 'minigame' | 'room' | 'evolution' | null;
  onClose: () => void;
  pet: PetData;
  points: number;
  ownedDecor: string[];
  equippedDecor: string[];
  roomPalette: string;
  isDark: boolean;
  onSetRoomPalette: (id: string) => void;
  onToggleOrBuyDecor: (item: RoomDecorItem) => void;
  onReward: (pointsDelta: number, affinityDelta: number, note: string) => void;
  onSelectStagePreview: (stage: PetStage) => void;
  onSelectForm: (form: PetForm) => void;
}

export const PetModals: React.FC<PetModalsProps> = ({
  activeModal,
  onClose,
  pet,
  points,
  ownedDecor,
  equippedDecor,
  roomPalette,
  isDark,
  onSetRoomPalette,
  onToggleOrBuyDecor,
  onReward,
  onSelectStagePreview,
  onSelectForm,
}) => {
  const [rpsMessage, setRpsMessage] = useState<string | null>(null);
  const [targetPos, setTargetPos] = useState({ x: 50, y: 50 });
  const [catchCount, setCatchCount] = useState(0);
  const [catchingActive, setCatchingActive] = useState(false);
  const [previewMotion, setPreviewMotion] = useState<PetActionState>('idle');

  if (!activeModal) return null;

  const surface = isDark ? 'bg-[#181a1f] text-zinc-100 border-zinc-800' : 'bg-white text-zinc-900 border-zinc-200';
  const subSurface = isDark ? 'bg-[#21242b] border-zinc-700/70' : 'bg-zinc-50 border-zinc-200';
  const muted = isDark ? 'text-zinc-400' : 'text-zinc-500';

  const handleRps = (choice: '가위' | '바위' | '보') => {
    const list: ('가위' | '바위' | '보')[] = ['가위', '바위', '보'];
    const opp = list[Math.floor(Math.random() * 3)];
    if (choice === opp) {
      setRpsMessage(`무승부 (${choice} vs ${opp}) · 친밀도 +4, 포인트 +10`);
      onReward(10, 4, '가위바위보로 즐거운 시간을 보냈습니다.');
    } else if (
      (choice === '가위' && opp === '보') ||
      (choice === '바위' && opp === '가위') ||
      (choice === '보' && opp === '바위')
    ) {
      setRpsMessage(`승리 (${choice} vs ${opp}) · 친밀도 +10, 포인트 +25`);
      onReward(25, 10, '가위바위보에서 이겨 친밀도가 크게 올랐습니다.');
    } else {
      setRpsMessage(`패배 (${choice} vs ${opp}) · 친밀도 +3, 포인트 +5`);
      onReward(5, 3, '함께 놀아주어 친밀도가 조금 올랐습니다.');
    }
  };

  const handleCatch = () => {
    setCatchCount((c) => c + 1);
    onReward(5, 3, '별 잡기 미니게임으로 친밀도가 올랐습니다.');
    setTargetPos({
      x: Math.floor(Math.random() * 76) + 12,
      y: Math.floor(Math.random() * 68) + 16,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border shadow-2xl p-6 max-h-[88vh] overflow-y-auto ${surface}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* MINIGAME MODAL */}
        {activeModal === 'minigame' && (
          <div>
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold">미니게임</h3>
                <p className={`text-xs mt-1 ${muted}`}>
                  가볍게 놀아주면서 친밀도와 방 꾸미기 포인트를 쌓을 수 있습니다.
                </p>
              </div>
              <button onClick={onClose} className={`p-1.5 rounded-lg cursor-pointer ${muted} hover:bg-zinc-500/10`}>
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div className={`p-4 rounded-xl border ${subSurface}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold">가위바위보</span>
                  <span className={`text-[11px] ${muted}`}>승리 시 친밀도 +10 · 포인트 +25</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['가위', '바위', '보'] as const).map((item) => (
                    <button
                      key={item}
                      onClick={() => handleRps(item)}
                      className={`py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#181a1f] border-zinc-700 hover:border-[#1a73e8]'
                          : 'bg-white border-zinc-200 hover:border-[#1a73e8] hover:text-[#1a73e8]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                {rpsMessage && (
                  <div className="mt-3 text-xs font-medium text-[#1a73e8] bg-blue-500/10 px-3 py-2 rounded-lg">
                    {rpsMessage}
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-xl border ${subSurface}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold">포커스 캐치</div>
                    <div className={`text-[11px] ${muted}`}>이동하는 별을 클릭할 때마다 친밀도 +3 · 포인트 +5</div>
                  </div>
                  <button
                    onClick={() => {
                      setCatchingActive(!catchingActive);
                      setCatchCount(0);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-medium cursor-pointer"
                  >
                    {catchingActive ? '종료' : '시작'}
                  </button>
                </div>

                {catchingActive && (
                  <div className="relative h-36 rounded-xl bg-zinc-900 overflow-hidden mt-3 border border-zinc-800">
                    <div className="absolute top-2.5 left-3 text-[11px] text-zinc-300 tabular-nums">
                      성공 횟수: {catchCount}회
                    </div>
                    <button
                      onClick={handleCatch}
                      style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 p-2 rounded-full bg-amber-400/20 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star size={18} fill="currentColor" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ROOM CUSTOMIZATION MODAL */}
        {activeModal === 'room' && (
          <div>
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold">방 꾸미기</h3>
                <p className={`text-xs mt-1 ${muted}`}>
                  보유 포인트: <span className="font-semibold text-[#1a73e8] tabular-nums">{points} pt</span>
                </p>
              </div>
              <button onClick={onClose} className={`p-1.5 rounded-lg cursor-pointer ${muted} hover:bg-zinc-500/10`}>
                <X size={16} />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <div className={`text-xs font-medium mb-2 ${muted}`}>방 배경 톤</div>
                <div className="grid grid-cols-2 gap-2">
                  {ROOM_PALETTES.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onSetRoomPalette(p.id)}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-xs font-medium cursor-pointer transition-colors ${
                        roomPalette === p.id
                          ? 'border-[#1a73e8] bg-blue-500/5'
                          : isDark
                          ? 'border-zinc-800 hover:border-zinc-700'
                          : 'border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full border ${p.bg} ${p.border}`} />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className={`text-xs font-medium mb-2 ${muted}`}>인테리어 오브젝트</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ROOM_DECOR_CATALOG.map((item) => {
                    const owned = ownedDecor.includes(item.id);
                    const equipped = equippedDecor.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        onClick={() => onToggleOrBuyDecor(item)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'border-[#1a73e8] bg-blue-500/5'
                            : isDark
                            ? 'border-zinc-800 hover:border-zinc-700'
                            : 'border-zinc-200 hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className={`p-1.5 rounded-lg ${isDark ? 'bg-zinc-800' : 'bg-zinc-100'}`}>
                            {renderDecorIcon(item.category, 15)}
                          </div>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              equipped
                                ? 'bg-[#1a73e8] text-white'
                                : owned
                                ? isDark
                                  ? 'bg-zinc-800 text-zinc-300'
                                  : 'bg-zinc-100 text-zinc-600'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {equipped ? '배치중' : owned ? '보유' : `${item.price} pt`}
                          </span>
                        </div>
                        <div className="text-xs font-medium">{item.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVOLUTION & FORMS GUIDE MODAL */}
        {activeModal === 'evolution' && (
          <div className="space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">형태 선택 & 성장 도감</h3>
                <p className={`text-xs mt-1 ${muted}`}>
                  6가지 캐릭터 형태를 자유롭게 변경하고, 상태별 모션과 친밀도 성장 단계를 확인할 수 있습니다.
                </p>
              </div>
              <button onClick={onClose} className={`p-1.5 rounded-lg cursor-pointer ${muted} hover:bg-zinc-500/10`}>
                <X size={16} />
              </button>
            </div>

            {/* Section 1: 6 Selectable Forms + Motion Preview Toggle */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className={`text-xs font-semibold ${muted}`}>캐릭터 형태 ({PET_FORMS.length}종)</span>
                <div className={`flex items-center p-0.5 rounded-lg border text-[11px] ${subSurface}`}>
                  {(
                    [
                      { id: 'idle', label: '기본' },
                      { id: 'sleeping', label: '수면' },
                      { id: 'eating', label: '간식' },
                      { id: 'happy', label: '기쁨' },
                      { id: 'playing', label: '놀기' },
                    ] as { id: PetActionState; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPreviewMotion(m.id)}
                      className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                        previewMotion === m.id
                          ? 'bg-[#1a73e8] text-white'
                          : `${muted} hover:text-zinc-900 dark:hover:text-zinc-100`
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {PET_FORMS.map((f) => {
                  const selected = pet.form === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSelectForm(f.id)}
                      className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1a73e8] bg-blue-500/5 ring-1 ring-[#1a73e8]/30'
                          : isDark
                          ? 'border-zinc-800 hover:border-zinc-700 bg-[#21242b]/60'
                          : 'border-zinc-200 hover:border-zinc-300 bg-zinc-50/70'
                      }`}
                    >
                      <div
                        className={`h-16 w-full rounded-lg flex items-center justify-center mb-2 ${
                          previewMotion === 'sleeping'
                            ? 'bg-[#1e2436]'
                            : isDark
                            ? 'bg-[#181a1f]'
                            : 'bg-white'
                        }`}
                      >
                        <PixelPet
                          form={f.id}
                          stage={pet.stage === 'egg' ? 'adult' : pet.stage}
                          actionState={previewMotion}
                          pixelSize={2.7}
                          animateMotion={true}
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${f.accentDot}`} />
                        <span className="text-xs font-semibold">{f.name}</span>
                      </div>
                      <span className={`text-[10px] mt-0.5 ${muted}`}>{f.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2: 5 Growth Stages */}
            <div>
              <div className={`text-xs font-semibold mb-2 ${muted}`}>친밀도 성장 단계 (현재 친밀도 {pet.affinity})</div>
              <div className="space-y-2">
                {AFFINITY_STAGES.map((stageInfo) => {
                  const isCurrent = pet.stage === stageInfo.stage;
                  const unlocked = pet.affinity >= stageInfo.minAffinity;
                  return (
                    <div
                      key={stageInfo.stage}
                      onClick={() => onSelectStagePreview(stageInfo.stage)}
                      className={`p-2.5 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'border-[#1a73e8] bg-blue-500/5'
                          : isDark
                          ? 'border-zinc-800 hover:border-zinc-700'
                          : 'border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                          isDark ? 'bg-[#21242b]' : 'bg-zinc-100'
                        }`}
                      >
                        <PixelPet
                          form={pet.form}
                          stage={stageInfo.stage}
                          actionState="idle"
                          pixelSize={2.3}
                          animateMotion={false}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold">{stageInfo.label}</span>
                          <span className={`text-[11px] font-medium ${isCurrent ? 'text-[#1a73e8]' : muted}`}>
                            {stageInfo.bondTitle}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1a73e8] text-white">
                              현재
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] mt-0.5 ${muted}`}>{stageInfo.description}</p>
                      </div>
                      <div
                        className={`text-[11px] font-medium tabular-nums shrink-0 ${
                          unlocked ? 'text-emerald-600' : muted
                        }`}
                      >
                        {stageInfo.minAffinity}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
