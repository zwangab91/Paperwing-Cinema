import { FILM_ACTS, FILM_SHOTS, POEM_VERSES } from './scriptData.ts';

export interface RenderedVideoEntry {
  url: string;
  extended: boolean;
  canExtend: boolean;
  durationSeconds: number;
  sizeBytes: number;
  updatedAt: string;
}

export interface RenderedScoreEntry {
  url: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface RenderedNarrationEntry {
  url: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface ExportedFilmEntry {
  url: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface ActiveJobEntry {
  id: string;
  kind: 'video' | 'extend' | 'score' | 'narration' | 'export';
  label: string;
  status: 'running' | 'error';
  message: string;
  startedAt: string;
}

export interface FilmManifest {
  videos: Record<string, RenderedVideoEntry>;
  scores: Record<number, RenderedScoreEntry>;
  narration: Record<string, RenderedNarrationEntry>;
  exportFile: ExportedFilmEntry | null;
  activeJobs: Record<string, ActiveJobEntry>;
}

export const EMPTY_MANIFEST: FilmManifest = {
  videos: {},
  scores: {},
  narration: {},
  exportFile: null,
  activeJobs: {},
};

export interface ProductionStats {
  renderedVideos: number;
  totalVideos: number;
  extendedVideos: number;
  renderedScores: number;
  totalScores: number;
  renderedNarration: number;
  totalNarration: number;
  totalRenderedVideoSeconds: number;
  hasExport: boolean;
  completionPercent: number;
}

export function computeProductionStats(manifest: FilmManifest): ProductionStats {
  const videoValues = Object.values(manifest.videos);
  const renderedVideos = videoValues.length;
  const extendedVideos = videoValues.filter((v) => v.extended).length;
  const totalRenderedVideoSeconds = Math.round(
    videoValues.reduce((sum, v) => sum + (v.durationSeconds || 0), 0)
  );
  const renderedScores = Object.keys(manifest.scores).length;
  const renderedNarration = Object.keys(manifest.narration).length;
  const totalVideos = FILM_SHOTS.length;
  const totalScores = FILM_ACTS.length;
  const totalNarration = POEM_VERSES.length;

  // Weighted completion: CGI videos carry 70%, orchestral scores 20%, voice recitation 10%
  const videoRatio = totalVideos > 0 ? renderedVideos / totalVideos : 0;
  const scoreRatio = totalScores > 0 ? renderedScores / totalScores : 0;
  const narrationRatio = totalNarration > 0 ? renderedNarration / totalNarration : 0;
  const completionPercent = Math.round(
    (videoRatio * 0.7 + scoreRatio * 0.2 + narrationRatio * 0.1) * 100
  );

  return {
    renderedVideos,
    totalVideos,
    extendedVideos,
    renderedScores,
    totalScores,
    renderedNarration,
    totalNarration,
    totalRenderedVideoSeconds,
    hasExport: Boolean(manifest.exportFile),
    completionPercent,
  };
}

export function resolveVideoLocalTime(
  filmTime: number,
  shotStartTime: number,
  videoDurationSeconds: number
): number {
  const safeDuration = Number.isFinite(videoDurationSeconds) && videoDurationSeconds > 0.2
    ? videoDurationSeconds
    : 25;
  const elapsed = Math.max(0, filmTime - shotStartTime);
  const tailClamp = Math.max(0, safeDuration - 0.04);
  // Avoid wrapping back to 0s at the tail of a 1:1 non-looping 25s shot
  if (elapsed <= safeDuration + 1.5) {
    return Math.min(elapsed, tailClamp);
  }
  const local = elapsed % safeDuration;
  return Math.min(local, tailClamp);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' && data.error.trim().length > 0
        ? data.error
        : `Server request failed (${res.status}).`
    );
  }
  return data;
}

export async function fetchFilmManifest(): Promise<FilmManifest> {
  const res = await fetch('/api/film/manifest', { cache: 'no-store' });
  return parseJsonResponse<FilmManifest>(res);
}

export async function renderShotVideo(
  shotId: string,
  extend = false
): Promise<FilmManifest> {
  const res = await fetch('/api/film/render-shot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shotId, extend }),
  });
  const data = await parseJsonResponse<{ ok: boolean; manifest: FilmManifest }>(res);
  return data.manifest;
}

export async function extendShotVideo(shotId: string): Promise<FilmManifest> {
  const res = await fetch('/api/film/extend-shot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shotId }),
  });
  const data = await parseJsonResponse<{ ok: boolean; manifest: FilmManifest }>(res);
  return data.manifest;
}

export async function renderActScore(actIndex: number): Promise<FilmManifest> {
  const res = await fetch('/api/film/render-score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actIndex }),
  });
  const data = await parseJsonResponse<{ ok: boolean; manifest: FilmManifest }>(res);
  return data.manifest;
}

export async function renderVerseNarration(cueId: string): Promise<FilmManifest> {
  const res = await fetch('/api/film/render-narration', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cueId }),
  });
  const data = await parseJsonResponse<{ ok: boolean; manifest: FilmManifest }>(res);
  return data.manifest;
}

export async function exportFilmMp4(): Promise<{
  shotCount: number;
  manifest: FilmManifest;
}> {
  const res = await fetch('/api/film/export-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  return parseJsonResponse<{ ok: boolean; shotCount: number; manifest: FilmManifest }>(res);
}
