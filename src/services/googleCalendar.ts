import { CalendarEvent, EventColor, GoogleUser } from '../types';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const USERINFO_API = 'https://www.googleapis.com/oauth2/v3/userinfo';
const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

const CLIENT_ID_STORAGE_KEY = 'tamadesk_google_client_id';

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke: (accessToken: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (envId) return envId;
  return localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() || '';
}

export function saveGoogleClientId(clientId: string): void {
  const trimmed = clientId.trim();
  if (trimmed) {
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed);
  } else {
    localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
  }
}

export function hasEnvClientId(): boolean {
  return Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim());
}

export function isGisLoaded(): boolean {
  return Boolean(window.google?.accounts?.oauth2?.initTokenClient);
}

export function requestGoogleAccessToken(clientId: string): Promise<{ accessToken: string; expiresAt: number }> {
  return new Promise((resolve, reject) => {
    if (!clientId) {
      reject(new Error('Google OAuth Client ID가 설정되지 않았습니다.'));
      return;
    }
    if (!isGisLoaded()) {
      reject(new Error('Google 로그인 스크립트를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.'));
      return;
    }

    const tokenClient = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google 인증에 실패했습니다.'));
          return;
        }
        const expiresInMs = (resp.expires_in || 3600) * 1000;
        resolve({
          accessToken: resp.access_token,
          expiresAt: Date.now() + expiresInMs - 60_000,
        });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google 로그인 팝업이 취소되었거나 차단되었습니다.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

export function revokeGoogleAccessToken(accessToken: string): void {
  if (window.google?.accounts?.oauth2?.revoke && accessToken) {
    window.google.accounts.oauth2.revoke(accessToken);
  }
}

export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUser> {
  const res = await fetch(USERINFO_API, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error('Google 계정 정보를 불러오지 못했습니다.');
  }
  const data = await res.json();
  return {
    name: data.name || data.email || 'Google 사용자',
    email: data.email || '',
    picture: data.picture,
  };
}

// Color mapping between local EventColor and Google Calendar colorId
const COLOR_TO_GOOGLE_ID: Record<EventColor, string> = {
  blue: '9',
  emerald: '10',
  amber: '5',
  rose: '11',
  violet: '3',
  slate: '8',
};

const GOOGLE_ID_TO_COLOR: Record<string, EventColor> = {
  '1': 'violet',
  '2': 'emerald',
  '3': 'violet',
  '4': 'rose',
  '5': 'amber',
  '6': 'amber',
  '7': 'blue',
  '8': 'slate',
  '9': 'blue',
  '10': 'emerald',
  '11': 'rose',
};

function getLocalTimezoneOffset(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

function addOneDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function parseGoogleEvent(item: any): CalendarEvent | null {
  if (!item || item.status === 'cancelled') return null;

  const isAllDay = Boolean(item.start?.date);
  let date = '';
  let startTime = '09:00';
  let endTime = '10:00';

  if (isAllDay) {
    date = item.start.date;
  } else if (item.start?.dateTime) {
    const startDt = new Date(item.start.dateTime);
    const endDt = item.end?.dateTime ? new Date(item.end.dateTime) : new Date(startDt.getTime() + 3600_000);
    date = `${startDt.getFullYear()}-${String(startDt.getMonth() + 1).padStart(2, '0')}-${String(startDt.getDate()).padStart(2, '0')}`;
    startTime = `${String(startDt.getHours()).padStart(2, '0')}:${String(startDt.getMinutes()).padStart(2, '0')}`;
    endTime = `${String(endDt.getHours()).padStart(2, '0')}:${String(endDt.getMinutes()).padStart(2, '0')}`;
  } else {
    return null;
  }

  return {
    id: `gcal_${item.id}`,
    googleEventId: item.id,
    title: item.summary || '(제목 없음)',
    date,
    allDay: isAllDay,
    startTime,
    endTime,
    location: item.location || '',
    description: item.description || '',
    color: GOOGLE_ID_TO_COLOR[item.colorId] || 'blue',
    source: 'google',
    htmlLink: item.htmlLink,
  };
}

function toGoogleEventPayload(ev: Omit<CalendarEvent, 'id' | 'source'>) {
  const tzOffset = getLocalTimezoneOffset();
  const payload: Record<string, any> = {
    summary: ev.title,
    description: ev.description || '',
    location: ev.location || '',
    colorId: COLOR_TO_GOOGLE_ID[ev.color] || '9',
  };

  if (ev.allDay) {
    payload.start = { date: ev.date };
    payload.end = { date: addOneDay(ev.date) };
  } else {
    const startStr = `${ev.date}T${ev.startTime || '09:00'}:00${tzOffset}`;
    const safeEndTime = ev.endTime && ev.endTime > ev.startTime ? ev.endTime : '23:59';
    const endStr = `${ev.date}T${safeEndTime}:00${tzOffset}`;
    payload.start = { dateTime: startStr };
    payload.end = { dateTime: endStr };
  }

  return payload;
}

export async function listGoogleCalendarEvents(
  accessToken: string,
  year: number,
  month: number // 0-indexed
): Promise<CalendarEvent[]> {
  // Fetch a 3-month window centered around the viewed month for smooth browsing
  const timeMin = new Date(year, month - 1, 1).toISOString();
  const timeMax = new Date(year, month + 2, 0, 23, 59, 59).toISOString();

  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
  });

  const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Google 캘린더 일정을 불러오지 못했습니다.');
  }

  const data = await res.json();
  const items: any[] = data.items || [];
  return items.map(parseGoogleEvent).filter((e): e is CalendarEvent => e !== null);
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  ev: Omit<CalendarEvent, 'id' | 'source'>
): Promise<CalendarEvent> {
  const res = await fetch(CALENDAR_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toGoogleEventPayload(ev)),
  });

  if (res.status === 401) throw new Error('AUTH_EXPIRED');
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Google 캘린더에 일정을 추가하지 못했습니다.');
  }

  const created = await res.json();
  const parsed = parseGoogleEvent(created);
  if (!parsed) throw new Error('생성된 일정 데이터를 해석하지 못했습니다.');
  return parsed;
}

export async function updateGoogleCalendarEvent(
  accessToken: string,
  googleEventId: string,
  ev: Omit<CalendarEvent, 'id' | 'source'>
): Promise<CalendarEvent> {
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(googleEventId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toGoogleEventPayload(ev)),
  });

  if (res.status === 401) throw new Error('AUTH_EXPIRED');
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Google 캘린더 일정을 수정하지 못했습니다.');
  }

  const updated = await res.json();
  const parsed = parseGoogleEvent(updated);
  if (!parsed) throw new Error('수정된 일정 데이터를 해석하지 못했습니다.');
  return parsed;
}

export async function deleteGoogleCalendarEvent(accessToken: string, googleEventId: string): Promise<void> {
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(googleEventId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) throw new Error('AUTH_EXPIRED');
  if (!res.ok && res.status !== 204 && res.status !== 410) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Google 캘린더 일정을 삭제하지 못했습니다.');
  }
}
