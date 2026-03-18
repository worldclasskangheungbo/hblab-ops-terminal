import { create } from 'zustand';
import { CH_NICHES, CH_COLORS, ContentItem, Channel, YtVideo } from './types';
import { checkClaudeStatus } from './claudeApi';

export type ViewType = 'cal' | 'kanban' | 'yt' | 'osmu' | 'dash';

const API_BASE = '/api';

function uid(): string {
  return 'ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getMonday(d: Date): Date {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const m = new Date(d);
  m.setDate(diff);
  m.setHours(0, 0, 0, 0);
  return m;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

async function apiFetch(path: string, opts?: RequestInit) {
  try {
    const r = await fetch(`${API_BASE}${path}`, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(opts?.headers || {}) },
    });
    if (!r.ok) throw new Error(`API ${r.status}`);
    return await r.json();
  } catch (e) {
    console.warn('[API]', path, e);
    return null;
  }
}

function initSampleItems(): ContentItem[] {
  const m = getMonday(new Date());
  const samples = [
    {title:'2026 금리 인하 영향 분석',ch:0,d:0,t:'18:00',st:'ready',o:'full'},
    {title:'역대 최대 사기 사건 TOP5',ch:1,d:1,t:'21:00',st:'edit', o:'shorts'},
    {title:'GPT-5 완전 분석',         ch:2,d:2,t:'18:00',st:'script',o:'shorts'},
    {title:'조선 왕조 몰락의 비밀',   ch:3,d:3,t:'10:00',st:'voice',o:'longform'},
    {title:'일론 머스크 재산 추적',   ch:4,d:4,t:'20:00',st:'plan',o:'full'},
    {title:'서울 아파트 버블 경고',   ch:5,d:5,t:'12:00',st:'done',o:'shorts'},
    {title:'미중 무역전쟁 2026 전망', ch:0,d:7,t:'18:00',st:'script',o:'full'},
    {title:'AI 범죄 수사 기술 분석',  ch:1,d:8,t:'21:00',st:'plan',o:'longform'},
  ];
  return samples.map(s => ({
    id: uid(),
    title: s.title,
    channel: s.ch,
    date: fmt(addDays(m, s.d)),
    time: s.t,
    status: s.st,
    osmu: s.o,
    memo: '',
  }));
}

interface AppState {
  weekStart: Date;
  items: ContentItem[];
  visibleCh: Set<number>;
  channels: Channel[];
  view: ViewType;
  claudeKey: string;
  gcpClientId: string;
  ytApiKey: string;
  ytConnected: boolean;
  ytVideos: YtVideo[];
  apiOnline: boolean;
  claudeConnected: boolean;
  claudeProvider: string;
  searchQuery: string;
  searchStatus: string;
  searchChannel: number | null;

  setView: (v: ViewType) => void;
  setWeekStart: (d: Date) => void;
  addItem: (item: ContentItem) => void;
  updateItem: (id: string, patch: Partial<ContentItem>) => void;
  deleteItem: (id: string) => void;
  moveItem: (id: string, date: string, channel: number) => void;
  toggleChannel: (id: number) => void;
  setSettings: (key: string, gcp: string, yt: string) => void;
  setYtConnected: (v: boolean) => void;
  setYtVideos: (v: YtVideo[]) => void;
  updateChannel: (id: number, name: string) => void;
  setSearch: (query: string, status: string, channel: number | null) => void;
  getFilteredItems: () => ContentItem[];
  persist: () => void;
  load: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  weekStart: getMonday(new Date()),
  items: [],
  visibleCh: new Set([0,1,2,3,4,5]),
  channels: CH_NICHES.map((n, i) => ({ id: i, name: n, hex: CH_COLORS[i] })),
  view: 'cal',
  claudeKey: '',
  gcpClientId: '',
  ytApiKey: '',
  ytConnected: false,
  ytVideos: [],
  apiOnline: false,
  claudeConnected: false,
  claudeProvider: 'none',
  searchQuery: '',
  searchStatus: '',
  searchChannel: null,

  setView: (v) => set({ view: v }),
  setWeekStart: (d) => set({ weekStart: d }),

  addItem: (item) => {
    set(s => ({ items: [...s.items, item] }));
    get().persist();
    apiFetch('/items', { method: 'POST', body: JSON.stringify(item) });
  },

  updateItem: (id, patch) => {
    set(s => ({ items: s.items.map(i => i.id === id ? { ...i, ...patch } : i) }));
    get().persist();
    apiFetch(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },

  deleteItem: (id) => {
    set(s => ({ items: s.items.filter(i => i.id !== id) }));
    get().persist();
    apiFetch(`/items/${id}`, { method: 'DELETE' });
  },

  moveItem: (id, date, channel) => {
    set(s => ({ items: s.items.map(i => i.id === id ? { ...i, date, channel } : i) }));
    get().persist();
    apiFetch(`/items/${id}`, { method: 'PATCH', body: JSON.stringify({ date, channel }) });
  },

  toggleChannel: (id) => {
    set(s => {
      const vis = new Set(s.visibleCh);
      vis.has(id) ? vis.delete(id) : vis.add(id);
      return { visibleCh: vis };
    });
  },

  setSettings: (key, gcp, yt) => {
    set({ claudeKey: key, gcpClientId: gcp, ytApiKey: yt });
    try {
      localStorage.setItem('hblab_claude_key', key);
      localStorage.setItem('hblab_gcp_client', gcp);
      localStorage.setItem('hblab_yt_api_key', yt);
    } catch(e) {}
    apiFetch('/settings', {
      method: 'PUT',
      body: JSON.stringify({ claude_key: key, gcp_client: gcp, yt_api_key: yt }),
    });
  },

  setYtConnected: (v) => set({ ytConnected: v }),
  setYtVideos: (v) => set({ ytVideos: v }),

  setSearch: (query, status, channel) => set({ searchQuery: query, searchStatus: status, searchChannel: channel }),

  getFilteredItems: () => {
    const s = get();
    let filtered = s.items;
    if (s.searchQuery) {
      const q = s.searchQuery.toLowerCase();
      filtered = filtered.filter(i => i.title.toLowerCase().includes(q) || i.memo?.toLowerCase().includes(q));
    }
    if (s.searchStatus) {
      filtered = filtered.filter(i => i.status === s.searchStatus);
    }
    if (s.searchChannel !== null) {
      filtered = filtered.filter(i => i.channel === s.searchChannel);
    }
    return filtered;
  },

  updateChannel: (id, name) => {
    set(s => ({
      channels: s.channels.map(c => c.id === id ? { ...c, name } : c)
    }));
    get().persist();
    apiFetch(`/channels/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
  },

  persist: () => {
    try {
      const s = get();
      localStorage.setItem('hblab_cal_items', JSON.stringify(s.items));
      localStorage.setItem('hblab_cal_channels', JSON.stringify(s.channels));
    } catch(e) {}
  },

  load: async () => {
    let claudeKey = '';
    let gcpClientId = '';
    let ytApiKey = '';

    try {
      claudeKey = localStorage.getItem('hblab_claude_key') || '';
      gcpClientId = localStorage.getItem('hblab_gcp_client') || '';
      ytApiKey = localStorage.getItem('hblab_yt_api_key') || '';
    } catch(e) {}

    let items: ContentItem[] = [];
    let channels = get().channels;
    let apiOnline = false;

    const health = await apiFetch('/healthz');
    if (health?.status === 'ok') {
      apiOnline = true;

      const dbSettings = await apiFetch('/settings');
      if (dbSettings) {
        if (dbSettings.claude_key && !claudeKey) claudeKey = dbSettings.claude_key;
        if (dbSettings.gcp_client && !gcpClientId) gcpClientId = dbSettings.gcp_client;
        if (dbSettings.yt_api_key && !ytApiKey) ytApiKey = dbSettings.yt_api_key;
      }

      const dbItems = await apiFetch('/items');
      if (dbItems && Array.isArray(dbItems) && dbItems.length > 0) {
        items = dbItems;
      }

      const dbChannels = await apiFetch('/channels');
      if (dbChannels && Array.isArray(dbChannels) && dbChannels.length > 0) {
        channels = dbChannels;
      }
    }

    if (!items.length) {
      try {
        const rawItems = localStorage.getItem('hblab_cal_items');
        if (rawItems) items = JSON.parse(rawItems);
      } catch(e) {}
    }

    if (!items.length) {
      try {
        const rawCh = localStorage.getItem('hblab_cal_channels');
        if (rawCh) channels = JSON.parse(rawCh);
      } catch(e) {}
      items = initSampleItems();
    }

    let claudeConnected = false;
    let claudeProvider = 'none';
    if (apiOnline) {
      const cs = await checkClaudeStatus();
      claudeConnected = cs.connected;
      claudeProvider = cs.provider;
    }

    set({ items, channels, apiOnline, claudeKey, gcpClientId, ytApiKey, claudeConnected, claudeProvider });
    get().persist();

    if (apiOnline) {
      apiFetch('/items/sync', { method: 'POST', body: JSON.stringify({ items }) });
      apiFetch('/channels/sync', { method: 'POST', body: JSON.stringify({ channels }) });
    }
  },
}));

export { uid, fmt, getMonday, addDays };
