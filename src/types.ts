export type EventColor = 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location?: string;
  description?: string;
  color: EventColor;
  completed?: boolean;
  source: 'local' | 'google';
  googleEventId?: string;
  htmlLink?: string;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
}

export interface GoogleUser {
  name: string;
  email: string;
  picture?: string;
}

export type PetActionState = 'idle' | 'walking' | 'eating' | 'playing' | 'sleeping' | 'happy';
export type PetStage = 'egg' | 'baby' | 'teen' | 'adult' | 'king';
export type PetForm = 'mochi' | 'cat' | 'dog' | 'penguin' | 'bunny' | 'slime';

export interface PetData {
  name: string;
  form: PetForm;
  fullness: number; // 15 - 100 (never dies!)
  energy: number; // 15 - 100 (never dies!)
  cleanliness: number; // 20 - 100
  affinity: number; // Cumulative bond points driving evolution & relationship level
  stage: PetStage;
  state: PetActionState;
  lastUpdated: number;
  statusNote: string;
}

export interface RoomDecorItem {
  id: string;
  name: string;
  price: number;
  category: 'plant' | 'lamp' | 'frame' | 'clock' | 'rug' | 'books';
}

export type SearchEngineId = 'google' | 'naver' | 'youtube' | 'github';
