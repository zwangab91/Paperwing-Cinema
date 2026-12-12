import { useEffect, useRef, useState } from 'react';
import {
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FILM_ACTS,
  FILM_DURATION_SECONDS,
} from '../film/scriptData';
import {
  resolveVideoLocalTime,
  type RenderedVideoEntry,
} from '../film/mediaClient';
import {
  formatTimecode,
  getActAtTime,
  type PlaybackState,
} from '../film/timeline';
import { FilmCanvas } from './FilmCanvas';

export type SubtitleMode = 'bilingual' | 'zh' | 'en' | 'off';

interface CinemaPlayerProps {
  playback: PlaybackState;
  isPlaying: boolean;
  hasStarted: boolean;
  speed: number;
  subtitleMode: SubtitleMode;
  isMuted: boolean;
  volume: number;
  narrationEnabled: boolean;
  prefersReducedMotion: boolean;
  activeShotVideo: RenderedVideoEntry | null;
  previousShotVideo: RenderedVideoEntry | null;
  nextShotVideo: RenderedVideoEntry | null;
  renderedVideoCount: number;
  hasLyriaScoreForAct: boolean;
  isRenderingCurrentShot: boolean;
  onStartFilm: () => void;
  onRenderCurrentShot: () => void;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onPrevShot: () => void;
  onNextShot: () => void;
  onCycleSpeed: () => void;
  onCycleSubtitles: () => void;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleNarration: () => void;
  onReplay: () => void;
}

const SUBTITLE_LABELS: Record<SubtitleMode, string> = {
  bilingual: '中/EN',
  zh: '中文',
  en: 'English',
  off: 'CC Off',
};

export function CinemaPlayer({
  playback,
  isPlaying,
  hasStarted,
  speed,
  subtitleMode,
  isMuted,
  volume,
  narrationEnabled,
  prefersReducedMotion,
  activeShotVideo,
  previousShotVideo,
  nextShotVideo,
  renderedVideoCount,
  hasLyriaScoreForAct,
  isRenderingCurrentShot,
  onStartFilm,
  onRenderCurrentShot,
  onTogglePlay,
  onSeek,
  onPrevShot,
  onNextShot,
  onCycleSpeed,
  onCycleSubtitles,
  onToggleMute,
  onVolumeChange,
  onToggleNarration,
  onReplay,
}: CinemaPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPct, setHoverPct] = useState<number>(0);

  const showRealVideo = Boolean(activeShotVideo) && !playback.isCredits;
  const isCrossDissolving =
    showRealVideo &&
    hasStarted &&
    playback.transitionAlpha < 0.995 &&
    Boolean(previousShotVideo) &&
    previousShotVideo?.url !== activeShotVideo?.url;
  const shotDuration = playback.shot.endTime - playback.shot.startTime;
  const shouldLoopActiveVideo = Boolean(
    activeShotVideo && activeShotVideo.durationSeconds + 1.5 < shotDuration
  );
  const totalRuntimeLabel = formatTimecode(FILM_DURATION_SECONDS);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keep active HTML5 <video> synchronized with film clock, speed, and play/pause state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeShotVideo || playback.isCredits) return;

    video.playbackRate = speed;

    const targetLocalTime = resolveVideoLocalTime(
      playback.time,
      playback.shot.startTime,
      activeShotVideo.durationSeconds
    );

    if (video.readyState >= 1) {
      const drift = Math.abs(video.currentTime - targetLocalTime);
      if (!isPlaying || drift > 0.75) {
        try {
          video.currentTime = targetLocalTime;
        } catch {
          // Ignore seek errors while media metadata is still settling
        }
      }
    }

    if (isPlaying && hasStarted) {
      if (video.paused && !video.ended) {
        void video.play().catch(() => {
          // Autoplay may require a user gesture; handled cleanly on click
        });
      }
    } else if (!video.paused) {
      video.pause();
    }
  }, [
    activeShotVideo,
    playback.time,
    playback.shot.startTime,
    playback.isCredits,
    isPlaying,
    hasStarted,
    speed,
  ]);

  // Keep outgoing previous-shot <video> synchronized near its tail during cross-dissolve
  useEffect(() => {
    const prevVideo = prevVideoRef.current;
    if (!prevVideo || !isCrossDissolving || !previousShotVideo) return;

    prevVideo.playbackRate = speed;
    const elapsedInNewShot = Math.max(0, playback.time - playback.shot.startTime);
    const tailAnchor = Math.max(0, previousShotVideo.durationSeconds - 2.25);
    const targetPrevTime = Math.min(
      Math.max(0, previousShotVideo.durationSeconds - 0.04),
      tailAnchor + elapsedInNewShot
    );

    if (prevVideo.readyState >= 1) {
      const drift = Math.abs(prevVideo.currentTime - targetPrevTime);
      if (!isPlaying || drift > 0.5) {
        try {
          prevVideo.currentTime = targetPrevTime;
        } catch {
          // Ignore seek errors while settling
        }
      }
    }

    if (isPlaying && hasStarted) {
      if (prevVideo.paused && !prevVideo.ended) {
        void prevVideo.play().catch(() => {});
      }
    } else if (!prevVideo.paused) {
      prevVideo.pause();
    }
  }, [
    isCrossDissolving,
    previousShotVideo,
    playback.time,
    playback.shot.startTime,
    isPlaying,
    hasStarted,
    speed,
  ]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in nested iframes; ignore cleanly
    }
  };

  const handleScrubPointer = (clientX: number) => {
    const bar = timelineRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(pct * FILM_DURATION_SECONDS);
  };

  const handleTimelineHover = (clientX: number) => {
    const bar = timelineRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHoverPct(pct * 100);
    setHoverTime(pct * FILM_DURATION_SECONDS);
  };

  const isEnded = playback.time >= FILM_DURATION_SECONDS - 0.15;
  const hoverAct = hoverTime !== null ? getActAtTime(hoverTime) : null;
  const subtitle = playback.activeSubtitle;
  const shotNumberPadded = String(playback.shot.shotNumber).padStart(2, '0');

  return (
    <section
      id="screening"
      aria-label="Cinema Screening Viewport"
      className="w-full"
    >
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden bg-[#050608] border border-[#1E2128] ${
          isFullscreen ? 'h-screen rounded-none border-0' : 'aspect-video rounded-xl'
        }`}
      >
        {/* Real Rendered CGI MP4 Video Layer with Dual-Video Cross-Dissolve */}
        {showRealVideo && activeShotVideo ? (
          <div className="absolute inset-0 bg-[#050608]">
            {/* Outgoing Shot Underlay during 2.2s Cross-Dissolve */}
            {isCrossDissolving && previousShotVideo && (
              <video
                key={`prev-${previousShotVideo.url}`}
                ref={prevVideoRef}
                src={previousShotVideo.url}
                playsInline
                muted
                preload="auto"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  v.playbackRate = speed;
                  const elapsedInNewShot = Math.max(0, playback.time - playback.shot.startTime);
                  const tailAnchor = Math.max(0, previousShotVideo.durationSeconds - 2.25);
                  try {
                    v.currentTime = Math.min(
                      Math.max(0, previousShotVideo.durationSeconds - 0.04),
                      tailAnchor + elapsedInNewShot
                    );
                  } catch {
                    // Ignore initial seek errors
                  }
                  if (isPlaying && hasStarted) {
                    void v.play().catch(() => {});
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {/* Incoming / Active Shot Video */}
            <video
              key={activeShotVideo.url}
              ref={videoRef}
              src={activeShotVideo.url}
              poster={playback.act.imagePath}
              playsInline
              muted
              loop={shouldLoopActiveVideo}
              preload="auto"
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                v.playbackRate = speed;
                const local = resolveVideoLocalTime(
                  playback.time,
                  playback.shot.startTime,
                  activeShotVideo.durationSeconds
                );
                try {
                  v.currentTime = local;
                } catch {
                  // Ignore initial seek errors
                }
                if (isPlaying && hasStarted) {
                  void v.play().catch(() => {});
                }
              }}
              style={{
                opacity: isCrossDissolving ? playback.transitionAlpha : 1,
              }}
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Authentic 2.39:1 CinemaScope letterbox bars */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-[11.5%] bg-[#050608]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 inset-x-0 h-[11.5%] bg-[#050608]"
            />

            {/* Luminous golden portal / lightning flash overlay */}
            {hasStarted && playback.flashAlpha > 0.01 && (
              <div
                aria-hidden="true"
                style={{ opacity: playback.flashAlpha * 0.72 }}
                className="pointer-events-none absolute inset-0 bg-[#FFF3D1]"
              />
            )}

            {/* Smooth theatrical fade-to-black at opening & closing credits */}
            {hasStarted && playback.fadeBlackAlpha > 0.01 && (
              <div
                aria-hidden="true"
                style={{ opacity: playback.fadeBlackAlpha }}
                className="pointer-events-none absolute inset-0 bg-[#050608]"
              />
            )}
          </div>
        ) : (
          /* Labeled Storyboard Plate Preview / End Credits Compositor */
          <FilmCanvas
            playback={playback}
            isPlaying={isPlaying}
            hasStarted={hasStarted}
            prefersReducedMotion={prefersReducedMotion}
          />
        )}

        {/* Hidden Next-Shot Video Preloader for Gapless Cuts */}
        {nextShotVideo && nextShotVideo.url !== activeShotVideo?.url && (
          <video
            key={nextShotVideo.url}
            src={nextShotVideo.url}
            preload="auto"
            muted
            playsInline
            aria-hidden="true"
            className="hidden"
          />
        )}

        {/* Opening Cinema Curtain before Watch Film is clicked */}
        {!hasStarted && (
          <div className="absolute inset-0 z-20 flex flex-col justify-center sm:justify-between bg-gradient-to-t from-[#050608]/92 via-[#050608]/45 to-[#050608]/55 px-5 py-4 sm:p-10 lg:p-14">
            <div className="hidden sm:flex items-center justify-between text-xs text-[#C7C1B5]">
              <span>Tang Dynasty Literary Feature · Li Bai (745 CE)</span>
              <span className="font-timecode">
                {totalRuntimeLabel} · 2.39:1 · {renderedVideoCount}/24 CGI MP4
              </span>
            </div>

            <div className="flex flex-col items-start max-w-2xl">
              <div className="hidden sm:flex items-center gap-3.5 mb-3">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center px-2 py-0.5 border border-[#B83B2A] text-[#E66552] font-serif-sc text-xs tracking-[0.2em] bg-[#B83B2A]/12 whitespace-nowrap shrink-0"
                >
                  青莲
                </span>
                <p className="text-xs sm:text-sm tracking-wide text-[#D4C9B6]">
                  Photorealistic CGI Video · Seamless Transitions · Traditional Chinese Orchestra
                </p>
              </div>

              <h1 className="font-serif-sc text-2xl sm:text-5xl lg:text-6xl font-semibold tracking-wider text-[#F7F4EC] text-balance leading-tight">
                梦游天姥吟留别
              </h1>
              <p className="font-editorial italic text-base sm:text-2xl lg:text-3xl text-[#D9C7A3] mt-0.5 sm:mt-1.5">
                A Song of Dreaming of Mount Tianmu
              </p>

              <p className="mt-3.5 text-sm sm:text-base text-[#CCC6BA] max-w-xl leading-relaxed hidden md:block">
                A ten-minute photorealistic CGI feature across six continuous acts—from the misty
                East China Sea and moonlit Mirror Lake to the thunder-split stone gate, the
                golden palace of immortals, and Li Bai’s unbowed awakening at dawn.
              </p>

              <div className="mt-3.5 sm:mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={onStartFilm}
                  className="inline-flex items-center gap-2 px-4 py-2 sm:px-6 sm:py-3 rounded-lg bg-[#B83B2A] hover:bg-[#C94533] text-[#FAF7F2] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
                >
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true" />
                  <span>
                    {renderedVideoCount > 0
                      ? `Play CGI Film (${totalRuntimeLabel})`
                      : `Preview Screening (${totalRuntimeLabel})`}
                  </span>
                </button>

                {!activeShotVideo && (
                  <button
                    type="button"
                    disabled={isRenderingCurrentShot}
                    onClick={onRenderCurrentShot}
                    className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-3 rounded-lg bg-[#14171F]/90 hover:bg-[#1E222E] border border-[#343948] disabled:opacity-60 text-[#F3EFE6] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
                  >
                    {isRenderingCurrentShot ? (
                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin text-[#D9B672]" aria-hidden="true" />
                    ) : (
                      <Film className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9B672]" aria-hidden="true" />
                    )}
                    <span>
                      {isRenderingCurrentShot
                        ? `Rendering Shot ${shotNumberPadded}…`
                        : `Render Shot ${shotNumberPadded} CGI Video (25s)`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-between text-xs text-[#A39D91]">
              <span>Space to Play / Pause · Arrow Keys to Seek</span>
              <span>Original Tang Verse & English Subtitles</span>
            </div>
          </div>
        )}

        {/* Active Playback Overlays (Subtitles + Subtle Act Slate) */}
        {hasStarted && (
          <>
            {/* Top subtle Act & Shot slate */}
            <div className="pointer-events-none absolute top-0 inset-x-0 z-10 flex items-center justify-between px-3.5 sm:px-7 py-1.5 sm:py-3 bg-gradient-to-b from-black/70 to-transparent">
              <div className="flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs text-[#E8E2D5]/90 min-w-0">
                <span className="font-medium text-[#D9B672] shrink-0">{playback.act.roman}</span>
                <span aria-hidden="true" className="text-[#8F897D]">·</span>
                <span className="font-serif-sc shrink-0">{playback.act.titleZh}</span>
                <span aria-hidden="true" className="hidden md:inline text-[#8F897D]">·</span>
                <span className="hidden md:inline text-[#C2BCB0] truncate">
                  Shot {playback.shot.shotNumber}/24 — {playback.shot.titleEn}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-xs shrink-0">
                <span
                  className={
                    showRealVideo && activeShotVideo
                      ? 'text-[#D9B672] font-medium'
                      : 'text-[#A39D91]'
                  }
                >
                  {showRealVideo && activeShotVideo
                    ? `CGI MP4 (${Math.round(activeShotVideo.durationSeconds)}s)`
                    : 'Storyboard Preview'}
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-[#6E695F]">·</span>
                <span className="font-timecode text-[#C9C3B6] hidden sm:inline">
                  {formatTimecode(playback.time)} / {totalRuntimeLabel}
                </span>
              </div>
            </div>

            {/* Cinema Subtitles inside seamless bottom gradient scrim */}
            {subtitle && subtitleMode !== 'off' && !playback.isCredits && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-6 pt-16 pb-[8.5%] sm:pb-[9%] bg-gradient-to-t from-[#050608] via-[#050608]/75 to-transparent text-center"
              >
                {(subtitleMode === 'bilingual' || subtitleMode === 'zh') && (
                  <p className="font-serif-sc text-base sm:text-2xl lg:text-[26px] font-semibold tracking-[0.12em] text-[#FAF7F0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] max-w-4xl">
                    {subtitle.zh}
                  </p>
                )}
                {(subtitleMode === 'bilingual' || subtitleMode === 'en') && (
                  <p className="font-editorial italic text-xs sm:text-lg lg:text-xl text-[#E8DFCE] mt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] max-w-3xl leading-snug">
                    {subtitle.en}
                  </p>
                )}
              </div>
            )}

            {/* Replay overlay when feature concludes */}
            {isEnded && !isPlaying && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 px-6 text-center">
                <p className="font-serif-sc text-2xl sm:text-3xl text-[#F7F4EC] tracking-widest">
                  终 · Fin
                </p>
                <p className="font-editorial italic text-lg text-[#D9C7A3] mt-1">
                  A Song of Dreaming of Mount Tianmu ({totalRuntimeLabel})
                </p>
                <button
                  type="button"
                  onClick={onReplay}
                  className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B83B2A] hover:bg-[#C94533] text-[#FAF7F2] text-sm font-medium transition-colors"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Watch Again</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Dedicated Cinema Control Deck directly beneath viewport */}
      <div className="mt-3 rounded-xl bg-[#101217] border border-[#1E2128] px-4 sm:px-5 py-3.5">
        {/* Interactive 12:00 Timeline Scrubber with 6 Act dividers */}
        <div className="relative pt-1 pb-2.5">
          {hoverTime !== null && hoverAct && (
            <div
              style={{ left: `${Math.max(10, Math.min(90, hoverPct))}%` }}
              className="pointer-events-none absolute -top-8 -translate-x-1/2 rounded bg-[#181B22] border border-[#2C303A] px-2.5 py-1 text-[11px] text-[#F3EFE6] whitespace-nowrap z-20"
            >
              <span className="font-timecode text-[#D9B672] mr-1.5">
                {formatTimecode(hoverTime)}
              </span>
              <span>{hoverAct.roman} · {hoverAct.titleZh}</span>
            </div>
          )}

          <div
            ref={timelineRef}
            role="slider"
            tabIndex={0}
            aria-label="Film timeline scrubber"
            aria-valuemin={0}
            aria-valuemax={FILM_DURATION_SECONDS}
            aria-valuenow={Math.round(playback.time)}
            aria-valuetext={`${formatTimecode(playback.time)} of ${formatTimecode(FILM_DURATION_SECONDS)}, ${playback.act.roman} ${playback.act.titleEn}`}
            onClick={(e) => handleScrubPointer(e.clientX)}
            onMouseMove={(e) => handleTimelineHover(e.clientX)}
            onMouseLeave={() => setHoverTime(null)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                onSeek(playback.time + 10);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                onSeek(playback.time - 10);
              }
            }}
            className="group relative h-5 flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8A25A] rounded"
          >
            <div className="relative w-full h-1.5 rounded-full bg-[#242832] overflow-hidden">
              <div
                style={{ width: `${playback.progress * 100}%` }}
                className="h-full bg-gradient-to-r from-[#B83B2A] to-[#C8A25A]"
              />
              {/* Act boundary hairline dividers */}
              {FILM_ACTS.slice(1).map((act) => (
                <span
                  key={act.roman}
                  aria-hidden="true"
                  style={{ left: `${(act.startTime / FILM_DURATION_SECONDS) * 100}%` }}
                  className="absolute top-0 bottom-0 w-px bg-[#07080A]/90"
                />
              ))}
            </div>
            {/* Playhead indicator */}
            <span
              aria-hidden="true"
              style={{ left: `${playback.progress * 100}%` }}
              className="absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#F3EFE6] border-2 border-[#B83B2A] shadow-sm transition-transform group-hover:scale-110"
            />
          </div>

          {/* Subtle Act timeline labels on desktop */}
          <div className="hidden md:flex items-center justify-between text-[11px] text-[#8E887C] mt-1">
            {FILM_ACTS.map((act) => {
              const isCurrent = playback.act.index === act.index;
              return (
                <button
                  key={act.roman}
                  type="button"
                  onClick={() => onSeek(act.startTime)}
                  className={`transition-colors whitespace-nowrap shrink-0 py-0.5 ${
                    isCurrent
                      ? 'text-[#D9B672] font-medium'
                      : 'hover:text-[#E5DFD2]'
                  }`}
                >
                  {act.roman} · {act.titleZh.split(' · ')[0]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transport & Audio Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1D2028]">
          {/* Left: Transport + Timecode */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause film' : 'Play film'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#B83B2A] hover:bg-[#C94533] text-[#FAF7F2] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8A25A]"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onPrevShot}
              aria-label="Previous shot"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#CFC9BD] hover:text-[#F7F4EC] hover:bg-[#1A1D24] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8A25A]"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNextShot}
              aria-label="Next shot"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#CFC9BD] hover:text-[#F7F4EC] hover:bg-[#1A1D24] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8A25A]"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="ml-1.5 pl-2.5 border-l border-[#222630] flex flex-col">
              <span className="font-timecode text-xs sm:text-sm text-[#F3EFE6]">
                {formatTimecode(playback.time)}{' '}
                <span className="text-[#7E786E]">
                  / {formatTimecode(FILM_DURATION_SECONDS)}
                </span>
              </span>
              <span className="text-[11px] text-[#9A9488] truncate max-w-[170px] sm:max-w-[290px]">
                {playback.shot.titleZh} · {hasLyriaScoreForAct ? 'Lyria Pro Orchestra' : 'Live Synth Score'}
              </span>
            </div>
          </div>

          {/* Right: Audio, Recitation, Subtitles, Speed, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Orchestral Score Mute + Volume */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'Unmute orchestral score' : 'Mute orchestral score'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#CFC9BD] hover:text-[#F7F4EC] hover:bg-[#1A1D24] transition-colors shrink-0"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#9A9488]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#D9B672]" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Orchestral score volume"
                className="cinema-range hidden sm:block w-16 md:w-20 cursor-pointer"
              />
            </div>

            {/* Classical Mandarin Recitation Toggle */}
            <button
              type="button"
              onClick={onToggleNarration}
              aria-pressed={narrationEnabled}
              aria-label={narrationEnabled ? 'Disable poetry recitation' : 'Enable poetry recitation'}
              className={`inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                narrationEnabled
                  ? 'bg-[#25211B] text-[#E6C57E] border border-[#5C4924]'
                  : 'text-[#BDB7AA] hover:text-[#F3EFE6] hover:bg-[#1A1D24]'
              }`}
            >
              {narrationEnabled ? (
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>吟诵</span>
            </button>

            {/* Subtitle Mode */}
            <button
              type="button"
              onClick={onCycleSubtitles}
              aria-label={`Cycle subtitles, currently ${SUBTITLE_LABELS[subtitleMode]}`}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium text-[#D5CFC2] hover:text-[#FAF7F0] hover:bg-[#1A1D24] transition-colors whitespace-nowrap shrink-0"
            >
              <Subtitles className="w-3.5 h-3.5 text-[#C8A25A]" aria-hidden="true" />
              <span>{SUBTITLE_LABELS[subtitleMode]}</span>
            </button>

            {/* Playback Speed */}
            <button
              type="button"
              onClick={onCycleSpeed}
              aria-label={`Playback speed ${speed}x, click to change`}
              className="inline-flex items-center justify-center px-3 h-10 rounded-lg font-timecode text-xs text-[#D5CFC2] hover:text-[#FAF7F0] hover:bg-[#1A1D24] transition-colors whitespace-nowrap shrink-0"
            >
              {speed}×
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen cinema mode'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#CFC9BD] hover:text-[#F7F4EC] hover:bg-[#1A1D24] transition-colors shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
