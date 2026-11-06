import type { Brief, Project, ProjectSummary, PublicSettings, Slide } from '../shared/types';

const JSON_HEADERS = { 'content-type': 'application/json' };

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `请求失败（${res.status}）`);
  }
  return data as T;
}

export async function fetchProjects(): Promise<ProjectSummary[]> {
  const res = await fetch('/api/projects');
  const data = await json<{ projects: ProjectSummary[] }>(res);
  return data.projects;
}

export async function fetchProject(id: string): Promise<Project> {
  const res = await fetch(`/api/projects/${id}`);
  const data = await json<{ project: Project }>(res);
  return data.project;
}

export async function saveProject(
  id: string,
  payload: { deck: Project['deck']; title?: string },
): Promise<Project> {
  const res = await fetch(`/api/projects/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  const data = await json<{ project: Project }>(res);
  return data.project;
}

export async function deleteProject(id: string): Promise<void> {
  const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
  await json(res);
}

export async function duplicateProject(id: string): Promise<Project> {
  const res = await fetch(`/api/projects/${id}/duplicate`, { method: 'POST' });
  const data = await json<{ project: Project }>(res);
  return data.project;
}

export async function fetchSettings(): Promise<PublicSettings> {
  const res = await fetch('/api/settings');
  const data = await json<{ settings: PublicSettings }>(res);
  return data.settings;
}

export async function updateSettings(patch: Partial<PublicSettings> & { apiKey?: string }): Promise<PublicSettings> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(patch),
  });
  const data = await json<{ settings: PublicSettings }>(res);
  return data.settings;
}

export async function clearApiKey(): Promise<PublicSettings> {
  const res = await fetch('/api/settings/key', { method: 'DELETE' });
  const data = await json<{ settings: PublicSettings }>(res);
  return data.settings;
}

export async function testSettings(patch: {
  provider: string;
  baseUrl: string;
  model: string;
  apiKey?: string;
}): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/settings/test', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(patch),
  });
  const data = await json<{ ok: boolean; message: string }>(res);
  return data;
}

export async function assistSlide(
  projectId: string,
  slideId: string,
  action: 'polish' | 'expand' | 'shorten' | 'note',
): Promise<{ patch: Partial<Slide>; engine: string; warning?: string }> {
  const res = await fetch(`/api/projects/${projectId}/assist`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ slideId, action }),
  });
  return json(res);
}

export interface StreamHandlers {
  onStage?: (stage: { key: string; label: string; detail: string; progress: number }) => void;
  onSlide?: (slide: { index: number; title: string; layout: string; total: number }) => void;
  onDone?: (payload: { project: Project; engine: string; warning?: string }) => void;
  onError?: (message: string) => void;
}

export async function generateDeck(brief: Brief, handlers: StreamHandlers, signal?: AbortSignal): Promise<void> {
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(brief),
    signal,
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.error || `生成请求失败（${res.status}）`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let done = false;
  while (!done) {
    const chunk = await reader.read();
    done = chunk.done;
    buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !done });
    let sep = buffer.indexOf('\n\n');
    while (sep !== -1) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const lines = block.split('\n');
      let event = 'message';
      let data = '';
      for (const line of lines) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (data) {
        try {
          const payload = JSON.parse(data);
          if (event === 'stage') handlers.onStage?.(payload);
          else if (event === 'slide') handlers.onSlide?.(payload);
          else if (event === 'done') handlers.onDone?.(payload);
          else if (event === 'error') handlers.onError?.(payload.message || '生成失败');
        } catch {
          // Ignore malformed keep-alive chunks.
        }
      }
      sep = buffer.indexOf('\n\n');
    }
  }
}

export async function downloadPptx(id: string, title: string): Promise<void> {
  const res = await fetch(`/api/projects/${id}/export.pptx`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as any)?.error || '导出失败');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'presentation').replace(/[\\/:*?"<>|]/g, '-')}.pptx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
