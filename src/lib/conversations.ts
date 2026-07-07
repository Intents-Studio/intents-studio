// Conversation history — persisted locally so the Chat feels like a real client
// (multiple threads, survives reloads) instead of a single volatile message array.
// Storage: browser localStorage today; swap for SQLite/IPC-backed storage later
// without changing this module's public shape.

export interface ToolExecution {
  toolName: string;
  status: 'running' | 'paused' | 'completed';
  args: any;
  result?: string;
  message?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  thought?: string;
  tools?: ToolExecution[];
  streaming?: boolean;
  mode?: 'local' | 'p2p';
  error?: boolean;
  rating?: 'up' | 'down';
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
}

const STORAGE_KEY = 'ip.chat.conversations.v1';
export const DEFAULT_TITLE = 'New chat';
const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'agent',
  text: 'Hello! I am your local Intent Agent. What would you like to do today?',
};

export function createConversation(): Conversation {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: DEFAULT_TITLE,
    messages: [{ ...WELCOME_MESSAGE, id: crypto.randomUUID() }],
    createdAt: now,
    updatedAt: now,
  };
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Conversation[];
  } catch {
    return [];
  }
}

export function saveConversations(list: Conversation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage full/unavailable — non-fatal, conversation just won't persist this session.
  }
}

/** Sort pinned-first, then most-recently-updated first — the order the rail displays. */
export function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

/** Derives a short title from the first user message once a conversation starts. */
export function deriveTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean || DEFAULT_TITLE;
}

export function relativeTime(ts: number): string {
  const diffMs = Date.now() - ts;
  const min = Math.round(diffMs / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString();
}
