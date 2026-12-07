import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { PetActionState, PetForm, PetStage } from '../types';

// --- SUBTLE SOUND ENGINE ---
let audioCtx: AudioContext | null = null;

export function playPetSound(type: 'tap' | 'feed' | 'bond' | 'complete' | 'sleep', muted = false) {
  if (muted) return;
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

    if (type === 'tap') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.06);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'feed') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(600, now + 0.07);
      osc.frequency.setValueAtTime(520, now + 0.14);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'bond') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      osc.frequency.setValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'sleep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.25);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

// --- PET FORMS CATALOG (6 Distinct Species/Forms) ---
export const PET_FORMS: {
  id: PetForm;
  name: string;
  subtitle: string;
  accentDot: string;
}[] = [
  { id: 'mochi', name: '모찌', subtitle: '클래식 둥근 펫', accentDot: 'bg-pink-400' },
  { id: 'cat', name: '네코', subtitle: '뾰족귀 고양이', accentDot: 'bg-zinc-400' },
  { id: 'dog', name: '시바', subtitle: '활발한 강아지', accentDot: 'bg-amber-400' },
  { id: 'penguin', name: '펭구', subtitle: '아기 펭귄', accentDot: 'bg-slate-600' },
  { id: 'bunny', name: '루비', subtitle: '긴 귀 토끼', accentDot: 'bg-rose-300' },
  { id: 'slime', name: '젤리', subtitle: '말랑한 슬라임', accentDot: 'bg-cyan-400' },
];

// --- AFFINITY & EVOLUTION SYSTEM (No Death!) ---
export const AFFINITY_STAGES: {
  stage: PetStage;
  label: string;
  bondTitle: string;
  minAffinity: number;
  nextAffinity: number;
  description: string;
}[] = [
  {
    stage: 'egg',
    label: '알',
    bondTitle: 'Lv.1 첫 만남',
    minAffinity: 0,
    nextAffinity: 30,
    description: '일정을 추가하거나 돌봐주면 곧 깨어납니다.',
  },
  {
    stage: 'baby',
    label: '베이비',
    bondTitle: 'Lv.2 친해지는 중',
    minAffinity: 30,
    nextAffinity: 100,
    description: '호기심이 많아 화면 주변을 살펴보기 시작합니다.',
  },
  {
    stage: 'teen',
    label: '틴',
    bondTitle: 'Lv.3 든든한 동료',
    minAffinity: 100,
    nextAffinity: 220,
    description: '새싹 장식이 생기고 더욱 활기차게 움직입니다.',
  },
  {
    stage: 'adult',
    label: '어덜트',
    bondTitle: 'Lv.4 단짝 파트너',
    minAffinity: 220,
    nextAffinity: 400,
    description: '깊은 친밀도를 쌓아 안정적으로 성숙한 모습입니다.',
  },
  {
    stage: 'king',
    label: '로열',
    bondTitle: 'Lv.5 영원한 파트너',
    minAffinity: 400,
    nextAffinity: 600,
    description: '최고 친밀도에 도달해 황금 왕관을 쓴 최종 형태입니다.',
  },
];

export function getStageFromAffinity(affinity: number): PetStage {
  if (affinity >= 400) return 'king';
  if (affinity >= 220) return 'adult';
  if (affinity >= 100) return 'teen';
  if (affinity >= 30) return 'baby';
  return 'egg';
}

export function getAffinityInfo(affinity: number) {
  const stage = getStageFromAffinity(affinity);
  const current = AFFINITY_STAGES.find((s) => s.stage === stage) || AFFINITY_STAGES[0];
  const progressRange = Math.max(1, current.nextAffinity - current.minAffinity);
  const progress = Math.min(100, Math.round(((affinity - current.minAffinity) / progressRange) * 100));
  return { ...current, progress };
}

// --- PIXEL COLOR PALETTE ---
const PALETTE: Record<string, string> = {
  ' ': 'transparent',
  '1': '#18181b', // Crisp dark outline / eyes
  '2': '#ffffff', // Pure white
  '3': '#f9a8d4', // Blush pink / inner ear
  '4': '#f59e0b', // Gold crown / beak / warm accent
  '5': '#fde68a', // Warm cream / shiba fur
  '6': '#d97706', // Caramel / ears / stripes
  '7': '#334155', // Penguin navy slate
  '8': '#67e8f9', // Slime sky cyan
  '9': '#06b6d4', // Slime deeper cyan
  'a': '#fb7185', // Open mouth / heart rose
  'b': '#cbd5e1', // Cat soft gray
  'c': '#94a3b8', // Cat medium gray / cushion
  'd': '#dbeafe', // Sleep cushion light blue
  'e': '#10b981', // Teen sprout green
};

type SpriteSet = {
  idle: [string[], string[]];
  sleep: [string[], string[]];
  eat: [string[], string[]];
  happy: string[];
};

const EGG_SPRITES: SpriteSet = {
  idle: [
    [
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      '  122233332221  ',
      ' 12222222222221 ',
      ' 12233322333221 ',
      ' 12333333333321 ',
      ' 12233333333221 ',
      '  122233332221  ',
      '  122222222221  ',
      '   1222222221   ',
      '    11111111    ',
      '                ',
      '                ',
    ],
    [
      '                ',
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      '  122233332221  ',
      ' 12222222222221 ',
      ' 12233322333221 ',
      ' 12333333333321 ',
      ' 12233333333221 ',
      '  122233332221  ',
      '   1222222221   ',
      '    11111111    ',
      '                ',
      '                ',
    ],
  ],
  sleep: [
    [
      '                ',
      '                ',
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      '  122222222221  ',
      ' 12222222222221 ',
      ' 12233222233221 ',
      '  122222222221  ',
      '  1d12222221d1  ',
      ' 1ddd111111ddd1 ',
      '  111111111111  ',
      '                ',
      '                ',
    ],
    [
      '                ',
      '                ',
      '                ',
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      ' 12222222222221 ',
      ' 12233222233221 ',
      '  122222222221  ',
      '  1d12222221d1  ',
      ' 1ddd111111ddd1 ',
      '  111111111111  ',
      '                ',
      '                ',
    ],
  ],
  eat: [
    [
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      '  122233332221  ',
      ' 12222222222221 ',
      ' 12233322333221 ',
      ' 12333333333321 ',
      ' 12233333333221 ',
      '  122233332221  ',
      '  122222222221  ',
      '   1222222221   ',
      '    11111111    ',
      '                ',
      '                ',
    ],
    [
      '                ',
      '      1111      ',
      '     122221     ',
      '    12222221    ',
      '   1223333221   ',
      '  122333333221  ',
      ' 12222222222221 ',
      ' 12233322333221 ',
      ' 12333333333321 ',
      ' 12233333333221 ',
      '  122233332221  ',
      '   1222222221   ',
      '    11111111    ',
      '                ',
      '                ',
      '                ',
    ],
  ],
  happy: [
    '      1111      ',
    '     122221     ',
    '    12222221    ',
    '   1223333221   ',
    '  122333333221  ',
    ' 12222222222221 ',
    ' 12233322333221 ',
    ' 12333333333321 ',
    ' 12233333333221 ',
    '  122233332221  ',
    '   1222222221   ',
    '    11111111    ',
    '                ',
    '                ',
    '                ',
    '                ',
  ],
};

// 6 Distinct Species / Forms with Dedicated Idle, Sleep, Eat, Happy Sprites
const FORM_SPRITES: Record<PetForm, SpriteSet> = {
  // 1. MOCHI — Classic cute round Tamagotchi
  mochi: {
    idle: [
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1222222221   ',
        '  122222222221  ',
        ' 12221222212221 ',
        ' 12221222212221 ',
        ' 12322222222321 ',
        ' 12222111122221 ',
        '  122222222221  ',
        '   1222222221   ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '    11111111    ',
        '   1222222221   ',
        '  122122221221  ',
        ' 12221222212221 ',
        ' 12322222222321 ',
        ' 12222211222221 ',
        '  122222222221  ',
        '   1222222221   ',
        '   1112222111   ',
        '      1111      ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '    11111111    ',
        '  112222222211  ',
        ' 12222222222221 ',
        ' 12211222211221 ',
        ' 12322211222321 ',
        ' 12222222222221 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '   1111111111   ',
        ' 11222222222211 ',
        ' 12211222211221 ',
        ' 12322222222321 ',
        ' 12222222222221 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1222222221   ',
        '  122222222221  ',
        ' 12221222212221 ',
        ' 12322211222321 ',
        ' 122221aa122221 ',
        ' 122221aa122221 ',
        '  122221122221  ',
        '   1222222221   ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '    11111111    ',
        '   1222222221   ',
        ' 12212122121221 ',
        ' 12322222222321 ',
        ' 12222111122221 ',
        ' 12222222222221 ',
        '  122222222221  ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '                ',
      '                ',
      '    11111111    ',
      '   1222222221   ',
      '  122122221221  ',
      ' 12212122121221 ',
      ' 12322222222321 ',
      ' 12222122122221 ',
      ' 12222211222221 ',
      '  122222222221  ',
      '   1221111221   ',
      '    11    11    ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },

  // 2. CAT — Pointed ears, soft gray stripes, swishing tail
  cat: {
    idle: [
      [
        '                ',
        '  11        11  ',
        ' 1bb1      1bb1 ',
        ' 1b3b111111b3b1 ',
        ' 1bbbb1cc1bbbb1 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1bb1bbbbbb1bb1 ',
        ' 1bb1bbbbbb1bb1 ',
        ' 1b3bb1221bb3b1 ',
        '  1bbbb11bbbb11 ',
        '   1bbbbbbbb1b1 ',
        '   1bb1111bb11  ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '  11        11  ',
        ' 1bb1      1bb1 ',
        ' 1b3b111111b3b1 ',
        ' 1bbbb1cc1bbbb1 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1bb1bbbbbb1bb1 ',
        ' 1bb1bbbbbb1bb1 ',
        ' 1b3bb1221bb3b1 ',
        '  1bbbb11bbbb1  ',
        '   1bbbbbbbb111 ',
        '   1bb1111bb1b1 ',
        '    11    11 1  ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '   11      11   ',
        '  1bb111111bb1  ',
        ' 1b3bbbccbbb3b1 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1bb11bbbb11bb1 ',
        ' 1b3bbb11bbb3b1 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '   1111111111   ',
        ' 11b3bbccbb3b11 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1bb11bbbb11bb1 ',
        ' 1b3bbbbbbbb3b1 ',
        ' 1bbbbbbbbbbbb1 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '                ',
        '  11        11  ',
        ' 1bb1      1bb1 ',
        ' 1b3b111111b3b1 ',
        ' 1bbbb1cc1bbbb1 ',
        ' 1bb1bbbbbb1bb1 ',
        ' 1b3bbb11bbb3b1 ',
        ' 1bbbb1aa1bbbb1 ',
        ' 1bbbb1aa1bbbb1 ',
        '  1bbbb11bbbb1  ',
        '   1bbbbbbbb1   ',
        '   1bb1111bb1   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '  11        11  ',
        ' 1bb1      1bb1 ',
        ' 1b3b111111b3b1 ',
        ' 1bbbb1cc1bbbb1 ',
        ' 1b1b1bbbb1b1b1 ',
        ' 1b3bbbbbbbb3b1 ',
        ' 1bbbb1111bbbb1 ',
        '  1bbbbbbbbbb1  ',
        '   1bbbbbbbb1   ',
        '   1bb1111bb1   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '                ',
      '  11        11  ',
      ' 1bb1      1bb1 ',
      ' 1b3b111111b3b1 ',
      ' 1bbbb1cc1bbbb1 ',
      ' 1bb1bbbbbb1bb1 ',
      ' 1b1b1bbbb1b1b1 ',
      ' 1b3bbb11bbb3b1 ',
      ' 1bbbb1221bbbb1 ',
      '  1bbbbbbbbbb1  ',
      '   1bb1111bb1   ',
      '    11    11    ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },

  // 3. DOG (Shiba) — Warm golden cream fur, caramel ears, cute snout
  dog: {
    idle: [
      [
        '                ',
        '  111      111  ',
        ' 16661    16661 ',
        ' 16551111115561 ',
        ' 15555555555551 ',
        ' 15515555551551 ',
        ' 15515222251551 ',
        ' 15522211222551 ',
        ' 15522122122551 ',
        '  1552222225511 ',
        '   155555555161 ',
        '   15511115511  ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '  111      111  ',
        ' 16661    16661 ',
        ' 16551111115561 ',
        ' 15555555555551 ',
        ' 15515555551551 ',
        ' 15515222251551 ',
        ' 15522211222551 ',
        ' 155221aa122551 ',
        '  155222222551  ',
        '   155555555111 ',
        '   155111155161 ',
        '    11    11 1  ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '  111      111  ',
        ' 16651111115661 ',
        ' 15555555555551 ',
        ' 15511555511551 ',
        ' 15522211222551 ',
        ' 15522222222551 ',
        ' 15555555555551 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '  111111111111  ',
        ' 16555555555561 ',
        ' 15511555511551 ',
        ' 15522211222551 ',
        ' 15522222222551 ',
        ' 15555555555551 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '                ',
        '  111      111  ',
        ' 16661    16661 ',
        ' 16551111115561 ',
        ' 15555555555551 ',
        ' 15515555551551 ',
        ' 15522211222551 ',
        ' 155221aa122551 ',
        ' 155221aa122551 ',
        '  155221122551  ',
        '   1555555551   ',
        '   1551111551   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '  111      111  ',
        ' 16661    16661 ',
        ' 16551111115561 ',
        ' 15555555555551 ',
        ' 15151555515151 ',
        ' 15522211222551 ',
        ' 15522111122551 ',
        '  155222222551  ',
        '   1555555551   ',
        '   1551111551   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '                ',
      '  111      111  ',
      ' 16661    16661 ',
      ' 16551111115561 ',
      ' 15515555551551 ',
      ' 15151555515151 ',
      ' 15322211222351 ',
      ' 155221aa122551 ',
      '  155222222551  ',
      '   1555555551   ',
      '   1551111551   ',
      '    11    11    ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },

  // 4. PENGUIN — Navy slate back, snowy belly, golden beak & flippers
  penguin: {
    idle: [
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1777777771   ',
        '  177227722771  ',
        '  172127721271  ',
        '  172224422271  ',
        ' 17722444422771 ',
        ' 17122222222171 ',
        ' 17122222222171 ',
        '  172222222271  ',
        '   1772222771   ',
        '   1441111441   ',
        '    11    11    ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1777777771   ',
        '  177227722771  ',
        '  172127721271  ',
        ' 11722244222711 ',
        ' 17722444422771 ',
        '  172222222271  ',
        '  172222222271  ',
        '  172222222271  ',
        '   1772222771   ',
        '   1441111441   ',
        '    11    11    ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '    11111111    ',
        '  117777777711  ',
        ' 17722277222771 ',
        ' 17211277211271 ',
        ' 17222244222271 ',
        ' 17722222222771 ',
        ' 17722222222771 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '   1111111111   ',
        ' 11722277222711 ',
        ' 17211277211271 ',
        ' 17222244222271 ',
        ' 17722222222771 ',
        ' 17722222222771 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1777777771   ',
        '  177227722771  ',
        '  172127721271  ',
        '  172244442271  ',
        ' 177224aa422771 ',
        ' 17122244222171 ',
        '  172222222271  ',
        '   1772222771   ',
        '   1441111441   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '    11111111    ',
        '   1777777771   ',
        '  177227722771  ',
        '  171217712171  ',
        ' 11722444422711 ',
        ' 17722244222771 ',
        '  172222222271  ',
        '   1772222771   ',
        '   1441111441   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '                ',
      '                ',
      '    11111111    ',
      '   1777777771   ',
      '  177227722771  ',
      '  171217712171  ',
      ' 11732444423711 ',
      ' 17722244222771 ',
      '  172222222271  ',
      '   1772222771   ',
      '   1441111441   ',
      '    11    11    ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },

  // 5. BUNNY — Long twin ears with soft pink inner ears
  bunny: {
    idle: [
      [
        '   11      11   ',
        '  1231    1321  ',
        '  1231    1321  ',
        '  1231    1321  ',
        '   1211111121   ',
        '  122222222221  ',
        ' 12212222221221 ',
        ' 12212222221221 ',
        ' 12322233222321 ',
        '  122221122221  ',
        '   1222222221   ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '  11        11  ',
        ' 1231      1321 ',
        '  1231    1321  ',
        '  1231    1321  ',
        '   1211111121   ',
        '  122222222221  ',
        ' 12212222221221 ',
        ' 12212222221221 ',
        ' 12322233222321 ',
        '  122221122221  ',
        '   1222222221   ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        ' 111        111 ',
        ' 12311111111321 ',
        '  112222222211  ',
        ' 12222222222221 ',
        ' 12211222211221 ',
        ' 12322233222321 ',
        ' 12222222222221 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        ' 11111111111111 ',
        ' 12322222222321 ',
        ' 12222222222221 ',
        ' 12211222211221 ',
        ' 12322233222321 ',
        ' 12222222222221 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '   11      11   ',
        '  1231    1321  ',
        '  1231    1321  ',
        '   1211111121   ',
        '  122222222221  ',
        ' 12212222221221 ',
        ' 12322233222321 ',
        ' 122221aa122221 ',
        '  122221122221  ',
        '   1222222221   ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '  11        11  ',
        ' 1231      1321 ',
        '  1231    1321  ',
        '   1211111121   ',
        '  122222222221  ',
        ' 12121222212121 ',
        ' 12322233222321 ',
        ' 12222111122221 ',
        '  122222222221  ',
        '   1221111221   ',
        '    11    11    ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '   11      11   ',
      '  1231    1321  ',
      '  1231    1321  ',
      '   1211111121   ',
      '  122222222221  ',
      ' 12121222212121 ',
      ' 12322233222321 ',
      ' 12222122122221 ',
      '  122221122221  ',
      '   1221111221   ',
      '    11    11    ',
      '                ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },

  // 6. SLIME — Translucent sky-cyan jelly blob with shiny specular highlight
  slime: {
    idle: [
      [
        '                ',
        '                ',
        '                ',
        '      1111      ',
        '    11888811    ',
        '   1822888881   ',
        '  188288888881  ',
        ' 18888188818881 ',
        ' 18888188818881 ',
        ' 18988888888981 ',
        ' 18998811889981 ',
        '  199999999991  ',
        '   1111111111   ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '     111111     ',
        '   1182888811   ',
        '  188288888881  ',
        ' 18881888881881 ',
        ' 18881888881881 ',
        ' 18988811888981 ',
        ' 19999999999991 ',
        '  111111111111  ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    sleep: [
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '     111111     ',
        '  111828888111  ',
        ' 18888888888881 ',
        ' 18811888811881 ',
        ' 18998888889981 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
        '   1111111111   ',
        ' 11828888888811 ',
        ' 18811888811881 ',
        ' 19999999999991 ',
        ' 1dd11111111dd1 ',
        ' 1dddddddddddd1 ',
        '  111111111111  ',
        '                ',
        '                ',
      ],
    ],
    eat: [
      [
        '                ',
        '                ',
        '                ',
        '      1111      ',
        '    11888811    ',
        '   1822888881   ',
        '  188818881881  ',
        ' 18888811888881 ',
        ' 188881aa188881 ',
        ' 189881aa188981 ',
        ' 18999911999981 ',
        '  111111111111  ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
      [
        '                ',
        '                ',
        '                ',
        '                ',
        '     111111     ',
        '   1182888811   ',
        '  188181818181  ',
        ' 18888888888881 ',
        ' 18988111188981 ',
        ' 19999999999991 ',
        '  111111111111  ',
        '                ',
        '                ',
        '                ',
        '                ',
        '                ',
      ],
    ],
    happy: [
      '                ',
      '                ',
      '                ',
      '      1111      ',
      '    11888811    ',
      '   1822888881   ',
      '  188188881881  ',
      ' 18818188181881 ',
      ' 18388811888381 ',
      ' 18998888889981 ',
      '  199999999991  ',
      '   1111111111   ',
      '                ',
      '                ',
      '                ',
      '                ',
    ],
  },
};

// Optional pixel crown overlay for 'king' stage & sprout for 'teen' stage
const CROWN_SPRITE = [
  '  141  141  141 ',
  '  1441144411441 ',
  '  1444444444441 ',
  '  1111111111111 ',
];

const SPROUT_SPRITE = [
  '     11  11     ',
  '    1ee11ee1    ',
  '     11e111     ',
  '       1        ',
];

const HEART_SPRITE = [
  ' 11 11 ',
  '1aa1aa1',
  '1aaaaa1',
  ' 1aaa1 ',
  '  1a1  ',
  '   1   ',
];

const SNACK_SPRITE = [
  '  1111  ',
  ' 144441 ',
  '1ee44ee1',
  '16666661',
  ' 144441 ',
  '  1111  ',
];

function PixelGrid({
  rows,
  pixelSize,
}: {
  rows: string[];
  pixelSize: number;
}) {
  return (
    <div className="inline-flex flex-col">
      {rows.map((row, y) => (
        <div key={y} className="flex">
          {row.split('').map((char, x) => (
            <div
              key={`${x}-${y}`}
              style={{
                width: `${pixelSize}px`,
                height: `${pixelSize}px`,
                backgroundColor: PALETTE[char] || 'transparent',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export const PixelPet: React.FC<{
  form?: PetForm;
  stage: PetStage;
  actionState?: PetActionState;
  isBlinking?: boolean;
  pixelSize?: number;
  flipX?: boolean;
  animateMotion?: boolean;
}> = ({
  form = 'mochi',
  stage,
  actionState = 'idle',
  isBlinking = true,
  pixelSize = 4.4,
  flipX = false,
  animateMotion = true,
}) => {
  // 2-frame pixel animation ticker
  const [frame, setFrame] = useState<0 | 1>(0);

  useEffect(() => {
    if (!animateMotion) return;
    const speed =
      actionState === 'sleeping'
        ? 1400
        : actionState === 'eating'
        ? 260
        : actionState === 'walking' || actionState === 'playing'
        ? 280
        : 750;
    const timer = setInterval(() => {
      setFrame((f) => (f === 0 ? 1 : 0));
    }, speed);
    return () => clearInterval(timer);
  }, [actionState, animateMotion]);

  const spriteSet = stage === 'egg' ? EGG_SPRITES : FORM_SPRITES[form] || FORM_SPRITES.mochi;

  let activeRows: string[];
  if (actionState === 'sleeping') {
    activeRows = spriteSet.sleep[frame];
  } else if (actionState === 'eating') {
    activeRows = spriteSet.eat[frame];
  } else if (actionState === 'happy' || actionState === 'playing') {
    activeRows = frame === 0 ? spriteSet.happy : spriteSet.idle[1];
  } else {
    activeRows = spriteSet.idle[frame];
  }

  // Stage scale modifier
  const stageScale =
    stage === 'baby' ? 0.92 : stage === 'teen' ? 0.98 : stage === 'adult' ? 1.04 : stage === 'king' ? 1.08 : 0.95;

  // Motion presets per state
  const motionConfig = (() => {
    if (!animateMotion) {
      return { animate: {}, transition: {} };
    }
    switch (actionState) {
      case 'sleeping':
        return {
          animate: {
            scaleY: [0.96, 1.03, 0.96],
            scaleX: [1.03, 0.98, 1.03],
            y: [2, 1, 2],
          },
          transition: { repeat: Infinity, duration: 3.2, ease: 'easeInOut' as const },
        };
      case 'eating':
        return {
          animate: {
            scaleY: [1, 0.92, 1.05, 1],
            scaleX: [1, 1.06, 0.96, 1],
            y: [0, 1, -2, 0],
          },
          transition: { repeat: Infinity, duration: 0.55, ease: 'easeInOut' as const },
        };
      case 'playing':
        return {
          animate: {
            y: [0, -14, 0, -8, 0],
            rotate: [0, -7, 7, -4, 0],
          },
          transition: { repeat: Infinity, duration: 0.85, ease: 'easeInOut' as const },
        };
      case 'happy':
        return {
          animate: {
            y: [0, -9, 0],
            scaleY: [1, 1.08, 0.94, 1],
            scaleX: [1, 0.95, 1.06, 1],
          },
          transition: { repeat: Infinity, duration: 0.75, ease: 'easeOut' as const },
        };
      case 'walking':
        return {
          animate: {
            y: [0, -7, 0],
            rotate: [-3, 3, -3],
          },
          transition: { repeat: Infinity, duration: 0.52, ease: 'easeInOut' as const },
        };
      default:
        return {
          animate: {
            y: [0, -2.5, 0],
            scaleY: [1, 1.02, 1],
          },
          transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' as const },
        };
    }
  })();

  const shouldBlink = isBlinking && actionState === 'idle';

  return (
    <div className="relative inline-flex flex-col items-center justify-center select-none">
      {/* SLEEPING FLOATING Zzz BUBBLES */}
      {animateMotion && actionState === 'sleeping' && (
        <div className="pointer-events-none absolute -top-5 -right-3 flex flex-col items-end">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 8, x: -4, scale: 0.7 }}
              animate={{ opacity: [0, 0.9, 0], y: [-2, -22], x: [0, 10], scale: [0.75, 1.05] }}
              transition={{
                repeat: Infinity,
                duration: 2.6,
                delay: i * 0.85,
                ease: 'easeOut',
              }}
              className="absolute text-[10px] font-bold text-indigo-500/90 tracking-tight"
            >
              {i === 0 ? 'Z' : 'z'}
            </motion.span>
          ))}
        </div>
      )}

      {/* HAPPY FLOATING PIXEL HEART */}
      {animateMotion && actionState === 'happy' && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.7 }}
          animate={{ opacity: [0, 1, 0], y: [-6, -24], scale: [0.8, 1.05, 0.9] }}
          transition={{ repeat: Infinity, duration: 1.1, ease: 'easeOut' }}
          className="pointer-events-none absolute -top-4 right-0"
        >
          <PixelGrid rows={HEART_SPRITE} pixelSize={Math.max(2, pixelSize * 0.55)} />
        </motion.div>
      )}

      {/* EATING PIXEL SNACK */}
      {animateMotion && actionState === 'eating' && (
        <motion.div
          animate={{ y: [0, -3, 0], scale: [1, 0.85, 1] }}
          transition={{ repeat: Infinity, duration: 0.5 }}
          className="pointer-events-none absolute -bottom-0.5 -right-4"
        >
          <PixelGrid rows={SNACK_SPRITE} pixelSize={Math.max(2.2, pixelSize * 0.6)} />
        </motion.div>
      )}

      {/* MAIN ANIMATED CHARACTER BODY */}
      <motion.div
        animate={motionConfig.animate}
        transition={motionConfig.transition}
        className="relative flex flex-col items-center"
        style={{ transformOrigin: 'bottom center' }}
      >
        {/* Stage Accessory: Royal Crown (king) or Sprout (teen) */}
        {stage === 'king' && actionState !== 'sleeping' && (
          <div className="-mb-1.5 z-10">
            <PixelGrid rows={CROWN_SPRITE} pixelSize={pixelSize * 0.72 * stageScale} />
          </div>
        )}
        {stage === 'teen' && actionState !== 'sleeping' && (
          <div className="-mb-1 z-10">
            <PixelGrid rows={SPROUT_SPRITE} pixelSize={pixelSize * 0.72 * stageScale} />
          </div>
        )}

        <div
          className={shouldBlink ? 'animate-blink' : ''}
          style={{
            transform: `scale(${stageScale}) scaleX(${flipX ? -1 : 1})`,
          }}
        >
          <PixelGrid rows={activeRows} pixelSize={pixelSize} />
        </div>
      </motion.div>
    </div>
  );
};
