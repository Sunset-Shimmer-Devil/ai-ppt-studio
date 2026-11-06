import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Project, ProjectSummary, PublicSettings, ProviderId } from '../shared/types';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

interface StoredSettings {
  provider: ProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
  updatedAt: string | null;
}

interface Database {
  projects: Project[];
}

const DEFAULT_SETTINGS: StoredSettings = {
  provider: 'demo',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  apiKey: '',
  updatedAt: null,
};

let dbCache: Database | null = null;
let settingsCache: StoredSettings | null = null;
let writeChain: Promise<void> = Promise.resolve();

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function atomicWrite(file: string, value: unknown): Promise<void> {
  await ensureDir();
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

export async function initStore(): Promise<void> {
  await ensureDir();
  const db = await readJson<Database>(DB_FILE, { projects: [] });
  dbCache = { projects: Array.isArray(db.projects) ? db.projects : [] };
  const settings = await readJson<StoredSettings>(SETTINGS_FILE, DEFAULT_SETTINGS);
  settingsCache = { ...DEFAULT_SETTINGS, ...settings };
  // Repair projects that were persisted by an older version.
  dbCache.projects = dbCache.projects.filter((p) => p && p.id && p.deck);
}

function queueWrite(fn: () => Promise<void>): Promise<void> {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => undefined);
  return next;
}

async function persistDb(): Promise<void> {
  if (!dbCache) return;
  await queueWrite(() => atomicWrite(DB_FILE, dbCache));
}

export function listProjects(): ProjectSummary[] {
  const projects = dbCache?.projects ?? [];
  return [...projects]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map((p) => ({
      id: p.id,
      title: p.title,
      topic: p.brief?.topic || p.title,
      themeId: p.deck?.themeId || 'paper',
      slideCount: p.deck?.slides?.length || 0,
      updatedAt: p.updatedAt,
      createdAt: p.createdAt,
      status: p.status,
      cover: p.deck?.slides?.[0]
        ? {
            title: p.deck.slides[0].title,
            subtitle: p.deck.slides[0].subtitle,
            kicker: p.deck.slides[0].kicker,
          }
        : undefined,
    }));
}

export function getProject(id: string): Project | undefined {
  return dbCache?.projects.find((p) => p.id === id);
}

export async function insertProject(project: Project): Promise<Project> {
  if (!dbCache) throw new Error('store not initialised');
  dbCache.projects.unshift(project);
  await persistDb();
  return project;
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'title' | 'deck' | 'brief' | 'status' | 'engine'>>,
): Promise<Project | undefined> {
  if (!dbCache) throw new Error('store not initialised');
  const project = dbCache.projects.find((p) => p.id === id);
  if (!project) return undefined;
  if (typeof patch.title === 'string') project.title = patch.title.slice(0, 120);
  if (patch.deck) {
    project.deck = patch.deck;
    project.title = patch.deck.title || project.title;
  }
  if (patch.brief) project.brief = patch.brief;
  if (patch.status) project.status = patch.status;
  if (patch.engine) project.engine = patch.engine;
  project.updatedAt = new Date().toISOString();
  await persistDb();
  return project;
}

export async function deleteProject(id: string): Promise<boolean> {
  if (!dbCache) throw new Error('store not initialised');
  const before = dbCache.projects.length;
  dbCache.projects = dbCache.projects.filter((p) => p.id !== id);
  if (dbCache.projects.length === before) return false;
  await persistDb();
  return true;
}

export async function duplicateProject(id: string): Promise<Project | undefined> {
  const project = getProject(id);
  if (!project) return undefined;
  const copy: Project = JSON.parse(JSON.stringify(project));
  copy.id = `p_${Math.random().toString(36).slice(2, 10)}`;
  copy.title = `${project.title} 副本`;
  copy.deck.title = copy.title;
  copy.createdAt = new Date().toISOString();
  copy.updatedAt = copy.createdAt;
  copy.status = 'draft';
  dbCache?.projects.unshift(copy);
  await persistDb();
  return copy;
}

export function getSettings(): StoredSettings {
  return settingsCache ?? { ...DEFAULT_SETTINGS };
}

export function getPublicSettings(): PublicSettings {
  const s = getSettings();
  const envKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
  return {
    provider: s.provider,
    baseUrl: s.baseUrl,
    model: s.model,
    hasKey: Boolean(s.apiKey || envKey),
    updatedAt: s.updatedAt,
  };
}

export function getApiKey(): string {
  return getSettings().apiKey || process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
}

export async function saveSettings(patch: Partial<StoredSettings>): Promise<PublicSettings> {
  const current = getSettings();
  const next: StoredSettings = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (patch.apiKey === '' && patch.provider === current.provider) {
    // An empty key submitted while keeping the same provider means "clear it".
    next.apiKey = '';
  }
  settingsCache = next;
  await queueWrite(() => atomicWrite(SETTINGS_FILE, next));
  return getPublicSettings();
}

export function dataFile(name: string): string {
  return path.join(DATA_DIR, name);
}
