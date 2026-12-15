/**
 * session-title - give a fresh Pi TUI session a generated display name from
 * its first prompt, so the Herdr sidebar row distinguishes sessions in the
 * same repo. The name is set with pi.setSessionName(), which makes Pi update
 * the terminal title to "π - <name> - <cwd>" and show the name in /resume.
 *
 * One call per fresh session: the first completed turn starts the model call
 * in the background with the first user prompt, and a success sets the name.
 * Failures stay silent and retry on the next turn while the session is
 * unnamed. A name the user sets always wins.
 *
 * Pure helpers are exported so `node --test` can cover them without Pi.
 */

export const MIN_TITLE_WORDS = 2;
export const MAX_TITLE_WORDS = 6;
export const MAX_TITLE_CHARS = 60;
export const MAX_PROMPT_CHARS = 2000;
export const TITLE_TIMEOUT_MS = 20_000;
export const TITLE_MAX_TOKENS = 64;

export const TITLE_SYSTEM_PROMPT =
  "Write a short name for a coding session from the user's first prompt. " +
  'Answer with 2 to 6 words in the same language as the prompt. ' +
  'Name the task in plain words. ' +
  'No file paths, commands, URLs, quotes, or explanation.';

export interface TitleRequestMessage {
  role: 'user';
  content: string;
  timestamp: number;
}

export interface TitleRequest {
  systemPrompt: string;
  messages: TitleRequestMessage[];
}

const QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['"', '"'],
  ["'", "'"],
  ['`', '`'],
  ['\u201c', '\u201d'],
  ['\u2018', '\u2019'],
];

const TRAILING_PUNCTUATION = /[.,;:!?]+$/;

/** Clean one model reply into a usable session name, or undefined. */
export function cleanTitle(raw: string): string | undefined {
  let title = raw.replace(/\s+/g, ' ').trim();
  let changed = true;
  while (changed) {
    changed = false;
    const trimmed = title.replace(TRAILING_PUNCTUATION, '').trim();
    if (trimmed !== title) {
      title = trimmed;
      changed = true;
    }
    for (const [open, close] of QUOTE_PAIRS) {
      if (title.length >= open.length + close.length && title.startsWith(open) && title.endsWith(close)) {
        title = title.slice(open.length, title.length - close.length).trim();
        changed = true;
      }
    }
  }
  if (title.length < 1 || title.length > MAX_TITLE_CHARS) return undefined;
  const words = title.split(' ').filter((word) => word.length > 0);
  if (words.length < MIN_TITLE_WORDS || words.length > MAX_TITLE_WORDS) return undefined;
  return title;
}

interface EntryLike {
  type?: unknown;
  message?: { role?: unknown; content?: unknown };
}

function messageText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts: string[] = [];
  for (const block of content) {
    if (block !== null && typeof block === 'object') {
      const text = (block as { type?: unknown; text?: unknown }).type === 'text' ? (block as { text?: unknown }).text : undefined;
      if (typeof text === 'string') parts.push(text);
    }
  }
  return parts.join('\n');
}

/** The first human user message text on the branch, or undefined. */
export function firstUserPrompt(entries: readonly unknown[]): string | undefined {
  for (const raw of entries) {
    const entry = raw as EntryLike | null;
    if (entry?.type !== 'message' || entry.message?.role !== 'user') continue;
    const text = messageText(entry.message.content).trim();
    if (text.length > 0) return text;
  }
  return undefined;
}

/** One user message capped at MAX_PROMPT_CHARS, with no tools. */
export function titleRequest(prompt: string): TitleRequest {
  return {
    systemPrompt: TITLE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: prompt.trim().slice(0, MAX_PROMPT_CHARS),
        timestamp: Date.now(),
      },
    ],
  };
}
