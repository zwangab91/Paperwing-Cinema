import {
  Download,
  Film,
  Loader2,
  Music,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { FilmAct, FilmShot } from '../film/scriptData';
import {
  computeProductionStats,
  formatFileSize,
  type FilmManifest,
} from '../film/mediaClient';

export interface ProductionQueueState {
  active: boolean;
  label: string;
  detail: string;
  completed: number;
  total: number;
}

interface ProductionStudioPanelProps {
  manifest: FilmManifest;
  currentAct: FilmAct;
  currentShot: FilmShot;
  queue: ProductionQueueState;
  busyKey: string | null;
  errorMessage: string | null;
  onRenderShot: (shotId: string, extend?: boolean) => void;
  onExtendShot: (shotId: string) => void;
  onRenderAct: (actIndex: number) => void;
  onRenderFullFilm: () => void;
  onStopQueue: () => void;
  onExportMp4: () => void;
  onDismissError: () => void;
}

export function ProductionStudioPanel({
  manifest,
  currentAct,
  currentShot,
  queue,
  busyKey,
  errorMessage,
  onRenderShot,
  onExtendShot,
  onRenderAct,
  onRenderFullFilm,
  onStopQueue,
  onExportMp4,
  onDismissError,
}: ProductionStudioPanelProps) {
  const stats = computeProductionStats(manifest);
  const currentVideo = manifest.videos[currentShot.id] ?? null;
  const activeServerJobs = Object.values(manifest.activeJobs);
  const isBusy = queue.active || busyKey !== null || activeServerJobs.length > 0;
  const isExporting = busyKey === 'export:mp4';
  const shotLabel = String(currentShot.shotNumber).padStart(2, '0');

  return (
    <section
      id="studio"
      aria-label="CGI Film Production Studio"
      className="mt-4 rounded-xl bg-[#0E1015] border border-[#1E2128] px-4 sm:px-6 py-4 sm:py-5"
    >
      {/* Header & Real Production Counters (Zero-Pill Discipline) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#B8995C]">
            Photorealistic CGI Production Studio
          </p>
          <p className="text-xs sm:text-sm text-[#CFC9BD] mt-0.5">
            Render genuine MP4 motion sequences, Lyria Pro Chinese orchestral tracks, and Mandarin poetry voiceovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A59F93] font-timecode">
          <span>
            CGI Shots{' '}
            <strong className="text-[#F3EFE6] font-medium">
              {stats.renderedVideos}/{stats.totalVideos}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#4F4B43]">·</span>
          <span>
            Lyria Scores{' '}
            <strong className="text-[#F3EFE6] font-medium">
              {stats.renderedScores}/{stats.totalScores}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#4F4B43]">·</span>
          <span>
            Voice{' '}
            <strong className="text-[#F3EFE6] font-medium">
              {stats.renderedNarration}/{stats.totalNarration}
            </strong>
          </span>
          {stats.totalRenderedVideoSeconds > 0 && (
            <>
              <span aria-hidden="true" className="text-[#4F4B43]">·</span>
              <span className="text-[#D9B672]">
                {stats.totalRenderedVideoSeconds}s rendered
              </span>
            </>
          )}
        </div>
      </div>

      {/* Primary Action Controls */}
      <div className="mt-4 pt-4 border-t border-[#1A1D24] flex flex-wrap items-center gap-2.5">
        {/* Render or Extend Current Shot */}
        {!currentVideo ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRenderShot(currentShot.id, true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#B83B2A] hover:bg-[#C94533] disabled:opacity-50 disabled:cursor-not-allowed text-[#FAF7F2] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
          >
            {busyKey === `video:${currentShot.id}` ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Film className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Render Shot {shotLabel} Video (25s)</span>
          </button>
        ) : currentVideo.canExtend ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onExtendShot(currentShot.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#B83B2A] hover:bg-[#C94533] disabled:opacity-50 disabled:cursor-not-allowed text-[#FAF7F2] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
          >
            {busyKey === `video:${currentShot.id}` ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Extend Shot {shotLabel} (+10s Seamless)</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRenderShot(currentShot.id, true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A1D25] hover:bg-[#232732] border border-[#2D3240] disabled:opacity-50 disabled:cursor-not-allowed text-[#EAE4D7] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Film className="w-4 h-4 text-[#D9B672]" aria-hidden="true" />
            <span>Re-render Shot {shotLabel} ({Math.round(currentVideo.durationSeconds)}s)</span>
          </button>
        )}

        {/* Render Active Act Batch */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onRenderAct(currentAct.index)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#171A22] hover:bg-[#212530] border border-[#2A2E3A] disabled:opacity-50 disabled:cursor-not-allowed text-[#EAE4D7] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
        >
          <Music className="w-3.5 h-3.5 text-[#C8A25A]" aria-hidden="true" />
          <span>Render {currentAct.roman} (4×25s + Score + Voice)</span>
        </button>

        {/* Render Full Coherent Feature */}
        <button
          type="button"
          disabled={isBusy}
          onClick={onRenderFullFilm}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#171A22] hover:bg-[#212530] border border-[#2A2E3A] disabled:opacity-50 disabled:cursor-not-allowed text-[#EAE4D7] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#C8A25A]" aria-hidden="true" />
          <span>Render Full Film (24×25s)</span>
        </button>

        {/* Stop Active Batch Queue */}
        {queue.active && (
          <button
            type="button"
            onClick={onStopQueue}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#2A1715] hover:bg-[#3A1E1B] border border-[#6E3026] text-[#F4B4A8] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Stop Queue</span>
          </button>
        )}

        {/* Assemble / Download MP4 */}
        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            type="button"
            disabled={isBusy || stats.renderedVideos === 0}
            onClick={onExportMp4}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#171A22] hover:bg-[#212530] border border-[#2A2E3A] disabled:opacity-40 disabled:cursor-not-allowed text-[#EAE4D7] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8A25A]" aria-hidden="true" />
            ) : (
              <Film className="w-3.5 h-3.5 text-[#C8A25A]" aria-hidden="true" />
            )}
            <span>Export MP4</span>
          </button>

          {manifest.exportFile && (
            <a
              href={manifest.exportFile.url}
              download="dream-of-mount-tianmu.mp4"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#241E14] hover:bg-[#2F2719] border border-[#5C4924] text-[#E6C57E] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download MP4 ({formatFileSize(manifest.exportFile.sizeBytes)})</span>
            </a>
          )}
        </div>
      </div>

      {/* Live Queue / Server Job Progress Bar */}
      {(queue.active || activeServerJobs.length > 0) && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 pt-3.5 border-t border-[#1A1D24] flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#EAE4D7] min-w-0">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D9B672] shrink-0" aria-hidden="true" />
              <span className="font-medium truncate">
                {queue.active ? queue.label : activeServerJobs[0]?.label}
              </span>
              <span aria-hidden="true" className="text-[#5B564E]">·</span>
              <span className="text-[#A8A296] truncate">
                {queue.active ? queue.detail : activeServerJobs[0]?.message}
              </span>
            </div>
            {queue.active && queue.total > 0 && (
              <span className="font-timecode text-[#D9B672] shrink-0">
                {queue.completed}/{queue.total}
              </span>
            )}
          </div>
          {queue.active && queue.total > 0 && (
            <div className="h-1.5 w-full rounded-full bg-[#1C2029] overflow-hidden">
              <div
                style={{
                  width: `${Math.max(4, Math.round((queue.completed / queue.total) * 100))}%`,
                }}
                className="h-full bg-gradient-to-r from-[#B83B2A] to-[#D9B672] transition-[width] duration-300"
              />
            </div>
          )}
        </div>
      )}

      {/* Real API Error Feedback */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-[#221210] border border-[#6E3026] px-4 py-3 flex items-start justify-between gap-3 text-xs text-[#F4C2B8]"
        >
          <p className="leading-relaxed">{errorMessage}</p>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error message"
            className="text-[#D99B8F] hover:text-white shrink-0 p-0.5"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
