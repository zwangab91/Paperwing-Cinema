import { Film, Loader2, Play, Sparkles } from 'lucide-react';
import type { FilmManifest } from '../film/mediaClient';
import { FILM_ACTS, FILM_SHOTS } from '../film/scriptData';
import { formatTimecode } from '../film/timeline';

interface ChaptersSectionProps {
  currentActIndex: number;
  currentShotId: string;
  manifest: FilmManifest;
  busyKey: string | null;
  queueActive: boolean;
  onJumpToTime: (seconds: number) => void;
  onRenderShot: (shotId: string) => void;
  onExtendShot: (shotId: string) => void;
  onRenderAct: (actIndex: number) => void;
}

export function ChaptersSection({
  currentActIndex,
  currentShotId,
  manifest,
  busyKey,
  queueActive,
  onJumpToTime,
  onRenderShot,
  onExtendShot,
  onRenderAct,
}: ChaptersSectionProps) {
  const isGlobalBusy = queueActive || busyKey !== null;

  return (
    <section
      id="chapters"
      aria-labelledby="chapters-heading"
      className="pt-16 pb-14 border-t border-[#1A1D24]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#B8995C] mb-2">
            Six Acts · Twenty-Four Photorealistic CGI Shots
          </p>
          <h2
            id="chapters-heading"
            className="font-serif-sc text-xl sm:text-3xl font-semibold text-[#F5F1E8] text-balance"
          >
            分幕镜头与光影 · Film Chapters
          </h2>
        </div>
        <p className="text-sm text-[#9D978B] max-w-md leading-relaxed">
          Jump to any shot in the ten-minute continuous timeline, where each 25-second CGI shot
          chains smoothly from the preceding frame across all six acts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FILM_ACTS.map((act) => {
          const actShots = FILM_SHOTS.filter((s) => s.actIndex === act.index);
          const renderedActCount = actShots.filter((s) => Boolean(manifest.videos[s.id])).length;
          const isActiveAct = currentActIndex === act.index;

          return (
            <article
              key={act.roman}
              className={`group flex flex-col rounded-xl overflow-hidden bg-[#0E1015] border transition-colors ${
                isActiveAct
                  ? 'border-[#C8A25A]/70'
                  : 'border-[#1E2128] hover:border-[#303542]'
              }`}
            >
              {/* Photorealistic CGI Plate Preview */}
              <button
                type="button"
                onClick={() => onJumpToTime(act.startTime)}
                aria-label={`Play ${act.roman}: ${act.titleEn} starting at ${formatTimecode(act.startTime)}`}
                className="relative aspect-video w-full overflow-hidden bg-[#151820] text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C8A25A]"
              >
                <img
                  src={act.imagePath}
                  alt={act.imageAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-[#090A0D]/20 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#D9B672] font-medium">
                      {act.roman} ·{' '}
                      <span className="font-timecode">
                        {formatTimecode(act.startTime)}–{formatTimecode(act.endTime)}
                      </span>
                    </p>
                    <h3 className="font-serif-sc text-lg font-semibold text-[#F7F4EC] mt-0.5">
                      {act.titleZh}
                    </h3>
                  </div>
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0A0C10]/80 border border-[#F3EFE6]/25 text-[#F7F4EC] group-hover:bg-[#B83B2A] group-hover:border-[#B83B2A] transition-colors shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                  </span>
                </div>
              </button>

              {/* Editorial Notes & 4-Shot Jump + Render List */}
              <div className="flex flex-col flex-1 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-editorial italic text-base text-[#DED7C8]">
                      {act.titleEn}
                    </p>
                    <p className="text-xs text-[#918B80] mt-1">
                      {act.lightingStyle}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGlobalBusy}
                    onClick={() => onRenderAct(act.index)}
                    aria-label={`Render all CGI videos and score for ${act.roman}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-[#171A22] hover:bg-[#B83B2A] border border-[#282C37] hover:border-[#B83B2A] disabled:opacity-45 text-[#E8E2D5] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Film className="w-3 h-3" aria-hidden="true" />
                    <span>Render {act.roman}</span>
                  </button>
                </div>

                <p className="text-xs text-[#A8A296] mt-3 leading-relaxed">
                  {act.cinematographyNote}
                </p>

                <div className="mt-3 flex items-center justify-between text-[11px] text-[#8D877B] font-timecode">
                  <span>{renderedActCount}/4 CGI MP4 Rendered</span>
                  <span>{manifest.scores[act.index] ? 'Lyria Score Ready' : 'Synth Preview'}</span>
                </div>

                <div className="mt-2.5 pt-3 border-t border-[#1B1E26] flex flex-col gap-1.5">
                  {actShots.map((shot) => {
                    const isCurrentShot = currentShotId === shot.id;
                    const rendered = manifest.videos[shot.id];
                    const isRenderingThis = busyKey === `video:${shot.id}`;

                    return (
                      <div
                        key={shot.id}
                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-md transition-colors ${
                          isCurrentShot
                            ? 'bg-[#1D1A15]'
                            : 'hover:bg-[#171A22]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onJumpToTime(shot.startTime)}
                          className={`flex-1 min-w-0 flex items-center justify-between gap-2 text-left text-xs ${
                            isCurrentShot
                              ? 'text-[#E6C57E]'
                              : 'text-[#B8B2A6] hover:text-[#F3EFE6]'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-timecode text-[#847E73] mr-1.5">
                              {String(shot.shotNumber).padStart(2, '0')}
                            </span>{' '}
                            <span className="font-serif-sc">{shot.titleZh}</span>
                          </span>
                          <span className="font-timecode text-[11px] text-[#8E887C] shrink-0">
                            {formatTimecode(shot.startTime)}
                          </span>
                        </button>

                        {/* Sibling Render / Extend Action (never nested inside jump button) */}
                        {isRenderingThis ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#D9B672] shrink-0 px-1.5">
                            <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            <span>Rendering</span>
                          </span>
                        ) : !rendered ? (
                          <button
                            type="button"
                            disabled={isGlobalBusy}
                            onClick={() => onRenderShot(shot.id)}
                            aria-label={`Render CGI video for Shot ${shot.shotNumber}: ${shot.titleEn}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#D5CFC2] hover:text-[#FAF7F0] bg-[#161922] hover:bg-[#B83B2A] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Film className="w-3 h-3" aria-hidden="true" />
                            <span>Render</span>
                          </button>
                        ) : rendered.canExtend ? (
                          <button
                            type="button"
                            disabled={isGlobalBusy}
                            onClick={() => onExtendShot(shot.id)}
                            aria-label={`Extend Shot ${shot.shotNumber} seamlessly by 10 seconds`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#E6C57E] hover:text-[#FAF7F0] bg-[#241E14] hover:bg-[#B83B2A] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            <span>+10s</span>
                          </button>
                        ) : (
                          <span className="font-timecode text-[11px] text-[#D9B672] px-1.5 shrink-0">
                            MP4 {Math.round(rendered.durationSeconds)}s
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
