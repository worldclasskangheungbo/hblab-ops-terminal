export const DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
export const DAYS_KO = ['월','화','수','목','금','토','일'];
export const HOURS = ['07:00','12:00','18:00','21:00'];

export const CH_COLORS = ['#ff4060','#2196f3','#00e676','#ff9800','#e040fb','#00bcd4'];
export const CH_NICHES = ['경제·금융','범죄·미스터리','테크·AI','역사·다큐','럭셔리·부자','부동산'];

export const STATUS: Record<string, StatusInfo> = {
  plan:  {label:'PLANNING',    short:'PLAN', dot:'#2a3050',next:'script'},
  script:{label:'SCRIPTED',    short:'SCRPT',dot:'#1565c0',next:'voice'},
  voice: {label:'RECORDING',   short:'VOICE',dot:'#6a1b9a',next:'edit'},
  edit:  {label:'EDITING',     short:'EDIT', dot:'#e65100',next:'ready'},
  ready: {label:'READY',       short:'READY',dot:'#00838f',next:'done'},
  done:  {label:'PUBLISHED',   short:'LIVE', dot:'#1b5e20',next:null},
};

export const OSMU_CHAINS: Record<string, string[]> = {
  longform:['YT LONGFORM'],
  shorts:  ['YT LONGFORM','THREADS POST'],
  full:    ['YT LONGFORM','THREADS POST','SHORTS HOOK','IG REELS'],
};

export interface StatusInfo {
  label: string;
  short: string;
  dot: string;
  next: string | null;
}

export interface Channel {
  id: number;
  name: string;
  hex: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'ck1', text: '리서치 완료', done: false },
  { id: 'ck2', text: '스크립트 작성', done: false },
  { id: 'ck3', text: '녹음/촬영', done: false },
  { id: 'ck4', text: '편집 완료', done: false },
  { id: 'ck5', text: '썸네일 제작', done: false },
  { id: 'ck6', text: '최종 검수', done: false },
];

export interface ContentItem {
  id: string;
  title: string;
  channel: number;
  date: string;
  time: string;
  status: string;
  osmu: string;
  memo: string;
  ytId?: string;
  ytUrl?: string;
  osmuGenerated?: boolean;
  generatedMeta?: GeneratedMeta | null;
  generatedScript?: string | null;
  thumbnailUrl?: string | null;
  checklist?: ChecklistItem[];
}

export interface GeneratedMeta {
  description?: string;
  tags?: string[];
  threads_post?: string;
  shorts_hook?: string;
  ig_caption?: string;
}

export interface YtVideo {
  id: string;
  title: string;
  publishedAt: string;
  scheduledAt: string | null;
  privacyStatus: string;
  thumbnail: string;
  views: number;
  likes: number;
  url: string;
}

export interface TimingData {
  weekly_schedule?: Record<string, Record<string, number>>;
  insight?: string;
  osmu_strategy?: string;
}
