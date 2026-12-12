import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChineseOrchestraEngine,
  PoetryNarrator,
  type InstrumentLevels,
} from './audio/chineseOrchestra';
import { ChaptersSection } from './components/ChaptersSection';
import { CinemaPlayer, type SubtitleMode } from './components/CinemaPlayer';
import { PoemSection } from './components/PoemSection';
import {
  ProductionStudioPanel,
  type ProductionQueueState,
} from './components/ProductionStudioPanel';
import { ScoreSection } from './components/ScoreSection';
import {
  EMPTY_MANIFEST,
  exportFilmMp4,
  extendShotVideo,
  fetchFilmManifest,
  renderActScore,
  renderShotVideo,
  renderVerseNarration,
  type FilmManifest,
} from './film/mediaClient';
import {
  FILM_ACTS,
  FILM_DURATION_SECONDS,
  FILM_SHOTS,
  POEM_VERSES,
  SCORE_MOVEMENTS,
} from './film/scriptData';
import {
  clampTime,
  formatTimecode,
  getNextShotTime,
  getPlaybackStateAtTime,
  getPrevShotTime,
} from './film/timeline';

const SPEED_OPTIONS = [1, 2, 4] as const;
const SUBTITLE_ORDER: SubtitleMode[] = ['bilingual', 'zh', 'en', 'off'];

const IDLE_QUEUE: ProductionQueueState = {
  active: false,
  label: '',
  detail: '',
  completed: 0,
  total: 0,
};

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const autostart = useMemo(() => shouldAutostart(), []);
  const [currentTime, setCurrentTime] = useState<number>(autostart ? 6 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autostart);
  const [hasStarted, setHasStarted] = useState<boolean>(autostart);
  const [speedIndex, setSpeedIndex] = useState<number>(0);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('bilingual');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.72);
  const [narrationEnabled, setNarrationEnabled] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [manifest, setManifest] = useState<FilmManifest>(EMPTY_MANIFEST);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [queue, setQueue] = useState<ProductionQueueState>(IDLE_QUEUE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [instrumentLevels, setInstrumentLevels] = useState<InstrumentLevels>({
    guqin: 0,
    xiao: 0,
    erhu: 0,
    pipa: 0,
    bianzhong: 0,
    drum: 0,
  });

  const speed = SPEED_OPTIONS[speedIndex];
  const orchestraRef = useRef<ChineseOrchestraEngine | null>(null);
  const narratorRef = useRef<PoetryNarrator | null>(null);
  const scoreAudioARef = useRef<HTMLAudioElement | null>(null);
  const scoreAudioBRef = useRef<HTMLAudioElement | null>(null);
  const activeScoreDeckRef = useRef<'A' | 'B'>('A');
  const currentScoreUrlRef = useRef<string | null>(null);
  const scoreFadeRafRef = useRef<number>(0);
  const narrationAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationInitRef = useRef<boolean>(false);
  const [isNarrationPlaying, setIsNarrationPlaying] = useState<boolean>(false);
  const lastSpokenCueRef = useRef<string | null>(null);
  const stopQueueRef = useRef<boolean>(false);
  const timeRef = useRef<number>(currentTime);
  timeRef.current = currentTime;

  const playback = useMemo(
    () => getPlaybackStateAtTime(currentTime),
    [currentTime]
  );

  const activeShotVideo = manifest.videos[playback.shot.id] ?? null;
  const previousShotVideo = playback.previousShot
    ? manifest.videos[playback.previousShot.id] ?? null
    : null;
  const nextShot = FILM_SHOTS[playback.shot.shotNumber] ?? null;
  const nextShotVideo = nextShot ? manifest.videos[nextShot.id] ?? null : null;
  const activeScoreEntry = manifest.scores[playback.act.index] ?? null;
  const hasLyriaScoreForAct = Boolean(activeScoreEntry);
  const renderedVideoCount = Object.keys(manifest.videos).length;

  // Fetch initial media manifest from Express server
  useEffect(() => {
    let cancelled = false;
    fetchFilmManifest()
      .then((data) => {
        if (!cancelled) {
          setManifest(data);
          if (!narrationInitRef.current && Object.keys(data.narration).length > 0) {
            narrationInitRef.current = true;
            setNarrationEnabled(true);
          }
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to reach film production server.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll manifest while any server job or batch queue is active
  const hasActiveServerJobs = Object.keys(manifest.activeJobs).length > 0;
  useEffect(() => {
    if (!queue.active && !busyKey && !hasActiveServerJobs) return;
    const id = window.setInterval(() => {
      fetchFilmManifest()
        .then((data) => setManifest(data))
        .catch(() => {
          // Ignore transient polling hiccups while active render is running
        });
    }, 3000);
    return () => window.clearInterval(id);
  }, [queue.active, busyKey, hasActiveServerJobs]);

  // Check prefers-reduced-motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Initialize fallback Web Audio orchestral synth & fallback narrator once
  useEffect(() => {
    orchestraRef.current = new ChineseOrchestraEngine();
    narratorRef.current = new PoetryNarrator();
    return () => {
      orchestraRef.current?.dispose();
      narratorRef.current?.stop();
    };
  }, []);

  // Sync fallback Web Audio synth (automatically muted when real Lyria Pro score plays for this Act)
  useEffect(() => {
    const orch = orchestraRef.current;
    if (!orch) return;
    orch.setMuted(isMuted || hasLyriaScoreForAct);
    orch.setVolume(volume);
  }, [isMuted, volume, hasLyriaScoreForAct]);

  useEffect(() => {
    const orch = orchestraRef.current;
    if (!orch) return;
    orch.setPlaying(isPlaying, timeRef.current);
    if (!isPlaying) {
      narratorRef.current?.stop();
      narrationAudioRef.current?.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    narratorRef.current?.setEnabled(narrationEnabled);
    if (!narrationEnabled) {
      narrationAudioRef.current?.pause();
    }
  }, [narrationEnabled]);

  // Dual-deck smooth Lyria Pro orchestral crossfader + gentle voice ducking
  const targetScoreVolume = isMuted ? 0 : volume * (isNarrationPlaying ? 0.64 : 1);
  const targetScoreVolRef = useRef<number>(targetScoreVolume);
  targetScoreVolRef.current = targetScoreVolume;

  useEffect(() => {
    const deckA = scoreAudioARef.current;
    const deckB = scoreAudioBRef.current;
    if (!deckA || !deckB) return;

    deckA.muted = isMuted;
    deckB.muted = isMuted;

    if (!activeScoreEntry || !isPlaying || !hasStarted) {
      if (scoreFadeRafRef.current) {
        window.cancelAnimationFrame(scoreFadeRafRef.current);
        scoreFadeRafRef.current = 0;
      }
      if (!deckA.paused) deckA.pause();
      if (!deckB.paused) deckB.pause();
      return;
    }

    const nextUrl = activeScoreEntry.url;
    const activeDeck = activeScoreDeckRef.current === 'A' ? deckA : deckB;
    const standbyDeck = activeScoreDeckRef.current === 'A' ? deckB : deckA;

    if (currentScoreUrlRef.current === nextUrl) {
      // Same Act track: keep playing and smoothly update volume (e.g. ducking or slider)
      if (activeDeck.paused) {
        activeDeck.volume = targetScoreVolRef.current;
        void activeDeck.play().catch(() => {});
      }
      return;
    }

    const isActCrossfade = currentScoreUrlRef.current !== null && !activeDeck.paused;
    currentScoreUrlRef.current = nextUrl;

    if (scoreFadeRafRef.current) {
      window.cancelAnimationFrame(scoreFadeRafRef.current);
      scoreFadeRafRef.current = 0;
    }

    if (isActCrossfade) {
      // Load new Act score onto standby deck and crossfade over 2.6s
      const outgoingDeck = activeDeck;
      const incomingDeck = standbyDeck;
      const outgoingStartVol = outgoingDeck.volume;
      activeScoreDeckRef.current = activeScoreDeckRef.current === 'A' ? 'B' : 'A';

      incomingDeck.src = nextUrl;
      incomingDeck.currentTime = 0;
      incomingDeck.volume = 0;
      incomingDeck.load();
      void incomingDeck.play().catch(() => {});

      const fadeDurationMs = 2600;
      const startTime = performance.now();

      const stepCrossfade = (now: number) => {
        const progress = Math.min(1, (now - startTime) / fadeDurationMs);
        const eased = -(Math.cos(Math.PI * progress) - 1) / 2;
        outgoingDeck.volume = Math.max(0, Math.min(1, outgoingStartVol * (1 - eased)));
        incomingDeck.volume = Math.max(0, Math.min(1, targetScoreVolRef.current * eased));

        if (progress < 1) {
          scoreFadeRafRef.current = window.requestAnimationFrame(stepCrossfade);
        } else {
          scoreFadeRafRef.current = 0;
          outgoingDeck.volume = 0;
          outgoingDeck.pause();
        }
      };

      scoreFadeRafRef.current = window.requestAnimationFrame(stepCrossfade);
    } else {
      // Fresh start or seek from paused: load on active deck with soft 0.8s fade-in
      standbyDeck.pause();
      standbyDeck.volume = 0;
      activeDeck.src = nextUrl;
      activeDeck.currentTime = 0;
      activeDeck.volume = 0;
      activeDeck.load();
      void activeDeck.play().catch(() => {});

      const fadeDurationMs = 800;
      const startTime = performance.now();
      const stepFadeIn = (now: number) => {
        const progress = Math.min(1, (now - startTime) / fadeDurationMs);
        activeDeck.volume = Math.max(0, Math.min(1, targetScoreVolRef.current * progress));
        if (progress < 1) {
          scoreFadeRafRef.current = window.requestAnimationFrame(stepFadeIn);
        } else {
          scoreFadeRafRef.current = 0;
        }
      };
      scoreFadeRafRef.current = window.requestAnimationFrame(stepFadeIn);
    }
  }, [activeScoreEntry, isPlaying, hasStarted, isMuted]);

  // Smoothly apply volume / narration ducking changes to whichever deck is currently active
  useEffect(() => {
    if (scoreFadeRafRef.current) return;
    const activeDeck =
      activeScoreDeckRef.current === 'A' ? scoreAudioARef.current : scoreAudioBRef.current;
    if (!activeDeck) return;
    activeDeck.muted = isMuted;
    activeDeck.volume = Math.max(0, Math.min(1, targetScoreVolume));
  }, [targetScoreVolume, isMuted]);

  useEffect(() => {
    return () => {
      if (scoreFadeRafRef.current) {
        window.cancelAnimationFrame(scoreFadeRafRef.current);
      }
    };
  }, []);

  // Smooth film playback clock (reads/writes timeRef.current directly so seeks apply instantaneously)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastFrame = performance.now();
    let lastUiCommit = lastFrame;

    const loop = (now: number) => {
      const dtSec = Math.min(0.12, (now - lastFrame) / 1000);
      lastFrame = now;
      const nextTime = clampTime(timeRef.current + dtSec * speed);
      timeRef.current = nextTime;
      orchestraRef.current?.syncTime(nextTime);

      if (now - lastUiCommit >= 33) {
        lastUiCommit = now;
        setCurrentTime(nextTime);
        if (hasLyriaScoreForAct) {
          // Reflect active orchestral movement voicing while Lyria Pro master plays
          const movement = SCORE_MOVEMENTS[playback.act.index] ?? SCORE_MOVEMENTS[0];
          const pulse = 0.72 + 0.24 * Math.sin(nextTime * 2.1);
          setInstrumentLevels({
            guqin: Math.min(1, movement.voiceMix.guqin * pulse),
            xiao: Math.min(1, movement.voiceMix.xiao * (0.7 + 0.25 * Math.cos(nextTime * 1.4))),
            erhu: Math.min(1, movement.voiceMix.erhu * (0.75 + 0.2 * Math.sin(nextTime * 1.7 + 1))),
            pipa: Math.min(1, movement.voiceMix.pipa * (0.65 + 0.3 * Math.sin(nextTime * 3.1))),
            bianzhong: Math.min(1, movement.voiceMix.bianzhong * (0.7 + 0.25 * Math.cos(nextTime * 0.9))),
            drum: Math.min(1, movement.voiceMix.drum * (0.6 + 0.35 * Math.abs(Math.sin(nextTime * 2.4)))),
          });
        } else if (orchestraRef.current) {
          setInstrumentLevels(orchestraRef.current.getInstrumentLevels());
        }
      }

      if (nextTime >= FILM_DURATION_SECONDS) {
        timeRef.current = FILM_DURATION_SECONDS;
        setCurrentTime(FILM_DURATION_SECONDS);
        setIsPlaying(false);
        return;
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed, hasLyriaScoreForAct, playback.act.index]);

  // Trigger Gemini 3.8 Flash TTS WAV narration (or fallback speechSynthesis) on subtitle cue change
  useEffect(() => {
    if (!isPlaying || !narrationEnabled || !hasStarted) return;
    const cue = playback.activeSubtitle;
    if (!cue) {
      lastSpokenCueRef.current = null;
      return;
    }
    if (lastSpokenCueRef.current === cue.id) return;
    lastSpokenCueRef.current = cue.id;

    const studioAudio = manifest.narration[cue.id];
    if (studioAudio && narrationAudioRef.current) {
      narratorRef.current?.stop();
      const el = narrationAudioRef.current;
      el.volume = isMuted ? 0 : Math.min(1, volume * 1.15);
      el.muted = isMuted;
      el.src = studioAudio.url;
      el.currentTime = 0;
      void el.play().catch(() => {});
    } else {
      narrationAudioRef.current?.pause();
      narratorRef.current?.speakCueIfNeeded(cue.id, cue.zh);
    }
  }, [
    isPlaying,
    narrationEnabled,
    hasStarted,
    playback.activeSubtitle,
    manifest.narration,
    isMuted,
    volume,
  ]);

  // Production Studio Handlers
  const handleRenderShot = useCallback(async (shotId: string, extend = true) => {
    setErrorMessage(null);
    setBusyKey(`video:${shotId}`);
    try {
      const updated = await renderShotVideo(shotId, extend);
      setManifest(updated);
      const shot = FILM_SHOTS.find((s) => s.id === shotId);
      if (shot) {
        timeRef.current = shot.startTime;
        setCurrentTime(shot.startTime);
        setHasStarted(true);
        setIsPlaying(true);
        orchestraRef.current?.resumeFromGesture();
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to render CGI shot.');
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleExtendShot = useCallback(async (shotId: string) => {
    setErrorMessage(null);
    setBusyKey(`video:${shotId}`);
    try {
      const updated = await extendShotVideo(shotId);
      setManifest(updated);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to extend CGI shot.');
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleComposeScore = useCallback(async (actIndex: number) => {
    setErrorMessage(null);
    setBusyKey(`score:${actIndex}`);
    try {
      const updated = await renderActScore(actIndex);
      setManifest(updated);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to compose Lyria Pro score.');
    } finally {
      setBusyKey(null);
    }
  }, []);

  const runBatchTasks = useCallback(
    async (
      tasks: Array<{
        key: string;
        label: string;
        detail: string;
        run: () => Promise<FilmManifest>;
      }>
    ) => {
      if (tasks.length === 0) return;
      stopQueueRef.current = false;
      setErrorMessage(null);
      setQueue({
        active: true,
        label: tasks[0].label,
        detail: tasks[0].detail,
        completed: 0,
        total: tasks.length,
      });

      try {
        for (let i = 0; i < tasks.length; i += 1) {
          if (stopQueueRef.current) break;
          const task = tasks[i];
          setBusyKey(task.key);
          setQueue({
            active: true,
            label: task.label,
            detail: task.detail,
            completed: i,
            total: tasks.length,
          });
          const updated = await task.run();
          setManifest(updated);
          setQueue({
            active: true,
            label: task.label,
            detail: 'Saved to film reel',
            completed: i + 1,
            total: tasks.length,
          });
        }
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Production queue encountered an error.'
        );
      } finally {
        setBusyKey(null);
        setQueue(IDLE_QUEUE);
      }
    },
    []
  );

  const handleRenderAct = useCallback(
    (actIndex: number) => {
      const act = FILM_ACTS[actIndex];
      if (!act) return;
      const tasks: Array<{
        key: string;
        label: string;
        detail: string;
        run: () => Promise<FilmManifest>;
      }> = [];

      const actShots = FILM_SHOTS.filter((s) => s.actIndex === actIndex);
      for (const shot of actShots) {
        const existing = manifest.videos[shot.id];
        if (!existing || existing.durationSeconds < 23) {
          tasks.push({
            key: `video:${shot.id}`,
            label: `Shot ${String(shot.shotNumber).padStart(2, '0')} · ${shot.titleZh}`,
            detail: 'Rendering 25s coherent photorealistic CGI MP4…',
            run: () => renderShotVideo(shot.id, true),
          });
        }
      }
      if (!manifest.scores[actIndex]) {
        tasks.push({
          key: `score:${actIndex}`,
          label: `${act.roman} Orchestral Score`,
          detail: 'Composing traditional Chinese orchestra via Lyria Pro…',
          run: () => renderActScore(actIndex),
        });
      }
      const actVerses = POEM_VERSES.filter((v) => v.actIndex === actIndex);
      for (const verse of actVerses) {
        if (!manifest.narration[verse.id]) {
          tasks.push({
            key: `narration:${verse.id}`,
            label: `Voice · ${verse.zh.slice(0, 8)}`,
            detail: 'Recording studio Mandarin classical poetry recitation…',
            run: () => renderVerseNarration(verse.id),
          });
        }
      }

      if (tasks.length === 0) {
        setErrorMessage(`${act.roman} already has all 25s CGI videos, Lyria score, and Mandarin narration rendered.`);
        return;
      }
      void runBatchTasks(tasks);
    },
    [manifest, runBatchTasks]
  );

  const handleRenderFullFilm = useCallback(() => {
    const tasks: Array<{
      key: string;
      label: string;
      detail: string;
      run: () => Promise<FilmManifest>;
    }> = [];

    for (const act of FILM_ACTS) {
      const actShots = FILM_SHOTS.filter((s) => s.actIndex === act.index);
      for (const shot of actShots) {
        const existing = manifest.videos[shot.id];
        if (!existing || existing.durationSeconds < 23) {
          tasks.push({
            key: `video:${shot.id}`,
            label: `Shot ${String(shot.shotNumber).padStart(2, '0')}/24 · ${shot.titleZh}`,
            detail: 'Rendering 25s coherent photorealistic CGI MP4…',
            run: () => renderShotVideo(shot.id, true),
          });
        }
      }
      if (!manifest.scores[act.index]) {
        tasks.push({
          key: `score:${act.index}`,
          label: `${act.roman} Orchestral Score`,
          detail: 'Composing Lyria Pro Chinese orchestral track…',
          run: () => renderActScore(act.index),
        });
      }
      const actVerses = POEM_VERSES.filter((v) => v.actIndex === act.index);
      for (const verse of actVerses) {
        if (!manifest.narration[verse.id]) {
          tasks.push({
            key: `narration:${verse.id}`,
            label: `Voice · ${verse.zh.slice(0, 8)}`,
            detail: 'Recording Mandarin classical poetry recitation…',
            run: () => renderVerseNarration(verse.id),
          });
        }
      }
    }

    if (tasks.length === 0) {
      setErrorMessage('All 24 coherent CGI shots, 6 Lyria orchestral movements, and 24 voiceovers are already rendered. Use Export MP4 to assemble the final feature file.');
      return;
    }
    void runBatchTasks(tasks);
  }, [manifest, runBatchTasks]);

  const handleStopQueue = useCallback(() => {
    stopQueueRef.current = true;
  }, []);

  const handleExportMp4 = useCallback(async () => {
    setErrorMessage(null);
    setBusyKey('export:mp4');
    try {
      const result = await exportFilmMp4();
      setManifest(result.manifest);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to export MP4 feature.');
    } finally {
      setBusyKey(null);
    }
  }, []);

  // Playback Controls
  const handleStartFilm = useCallback(() => {
    setHasStarted(true);
    if (timeRef.current >= FILM_DURATION_SECONDS - 0.5) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    setIsPlaying(true);
    orchestraRef.current?.resumeFromGesture();
  }, []);

  const handleTogglePlay = useCallback(() => {
    setHasStarted(true);
    orchestraRef.current?.resumeFromGesture();
    setIsPlaying((prev) => {
      if (!prev && timeRef.current >= FILM_DURATION_SECONDS - 0.5) {
        timeRef.current = 0;
        setCurrentTime(0);
      }
      return !prev;
    });
  }, []);

  const handleSeek = useCallback((seconds: number) => {
    const next = clampTime(seconds);
    timeRef.current = next;
    lastSpokenCueRef.current = null;
    setHasStarted(true);
    setCurrentTime(next);
    orchestraRef.current?.resumeFromGesture();
    orchestraRef.current?.syncTime(next);
    narratorRef.current?.stop();
    narrationAudioRef.current?.pause();
  }, []);

  const handleJumpAndPlay = useCallback((seconds: number) => {
    const next = clampTime(seconds);
    timeRef.current = next;
    lastSpokenCueRef.current = null;
    setHasStarted(true);
    setCurrentTime(next);
    setIsPlaying(true);
    orchestraRef.current?.resumeFromGesture();
    orchestraRef.current?.syncTime(next);
    narratorRef.current?.stop();
    narrationAudioRef.current?.pause();
    document.getElementById('screening')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handlePrevShot = useCallback(() => {
    handleSeek(getPrevShotTime(timeRef.current));
  }, [handleSeek]);

  const handleNextShot = useCallback(() => {
    handleSeek(getNextShotTime(timeRef.current));
  }, [handleSeek]);

  const handleCycleSpeed = useCallback(() => {
    setSpeedIndex((i) => (i + 1) % SPEED_OPTIONS.length);
  }, []);

  const handleCycleSubtitles = useCallback(() => {
    setSubtitleMode((mode) => {
      const idx = SUBTITLE_ORDER.indexOf(mode);
      return SUBTITLE_ORDER[(idx + 1) % SUBTITLE_ORDER.length];
    });
  }, []);

  const handleVolumeChange = useCallback(
    (vol: number) => {
      setVolume(vol);
      if (vol > 0 && isMuted) {
        setIsMuted(false);
      }
    },
    [isMuted]
  );

  const handleReplay = useCallback(() => {
    timeRef.current = 0;
    lastSpokenCueRef.current = null;
    setHasStarted(true);
    setCurrentTime(0);
    setIsPlaying(true);
    orchestraRef.current?.resumeFromGesture();
    orchestraRef.current?.syncTime(0);
  }, []);

  // Cinema keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        handleSeek(timeRef.current + 10);
      } else if (e.key === 'ArrowLeft') {
        handleSeek(timeRef.current - 10);
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted((m) => !m);
      } else if (e.key.toLowerCase() === 'c') {
        handleCycleSubtitles();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSeek, handleCycleSubtitles]);

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F3EFE6]">
      {/* Hidden Dual-Deck Lyria Pro Orchestral Audio + Gemini 3.8 Flash TTS Recitation */}
      <audio ref={scoreAudioARef} loop preload="auto" aria-hidden="true" />
      <audio ref={scoreAudioBRef} loop preload="auto" aria-hidden="true" />
      <audio
        ref={narrationAudioRef}
        preload="auto"
        aria-hidden="true"
        onPlay={() => setIsNarrationPlaying(true)}
        onPause={() => setIsNarrationPlaying(false)}
        onEnded={() => setIsNarrationPlaying(false)}
      />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#07080A]/90 backdrop-blur-md border-b border-[#191C23]">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#screening"
            className="font-serif-sc text-lg font-semibold tracking-wider text-[#F7F4EC] whitespace-nowrap shrink-0"
          >
            梦游天姥吟留别
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm text-[#B8B2A5]"
          >
            <a
              href="#screening"
              className="hover:text-[#F7F4EC] transition-colors whitespace-nowrap shrink-0"
            >
              Screening
            </a>
            <a
              href="#chapters"
              className="hover:text-[#F7F4EC] transition-colors whitespace-nowrap shrink-0"
            >
              Chapters
            </a>
            <a
              href="#poem"
              className="hover:text-[#F7F4EC] transition-colors whitespace-nowrap shrink-0"
            >
              Poem & Notes
            </a>
            <a
              href="#score"
              className="hover:text-[#F7F4EC] transition-colors whitespace-nowrap shrink-0"
            >
              Orchestral Score
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#B83B2A] hover:bg-[#C94533] text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A25A]"
            >
              {isPlaying ? 'Pause Film' : hasStarted ? 'Resume Film' : 'Watch Film'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-6 sm:pt-8">
        {/* Main Photorealistic CGI Film Player */}
        <CinemaPlayer
          playback={playback}
          isPlaying={isPlaying}
          hasStarted={hasStarted}
          speed={speed}
          subtitleMode={subtitleMode}
          isMuted={isMuted}
          volume={volume}
          narrationEnabled={narrationEnabled}
          prefersReducedMotion={prefersReducedMotion}
          activeShotVideo={activeShotVideo}
          previousShotVideo={previousShotVideo}
          nextShotVideo={nextShotVideo}
          renderedVideoCount={renderedVideoCount}
          hasLyriaScoreForAct={hasLyriaScoreForAct}
          isRenderingCurrentShot={busyKey === `video:${playback.shot.id}`}
          onStartFilm={handleStartFilm}
          onRenderCurrentShot={() => void handleRenderShot(playback.shot.id, true)}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onPrevShot={handlePrevShot}
          onNextShot={handleNextShot}
          onCycleSpeed={handleCycleSpeed}
          onCycleSubtitles={handleCycleSubtitles}
          onToggleMute={() => setIsMuted((m) => !m)}
          onVolumeChange={handleVolumeChange}
          onToggleNarration={() => setNarrationEnabled((n) => !n)}
          onReplay={handleReplay}
        />

        {/* Photorealistic CGI Video, Lyria Score & MP4 Export Studio */}
        <ProductionStudioPanel
          manifest={manifest}
          currentAct={playback.act}
          currentShot={playback.shot}
          queue={queue}
          busyKey={busyKey}
          errorMessage={errorMessage}
          onRenderShot={(shotId, extend) => void handleRenderShot(shotId, extend)}
          onExtendShot={(shotId) => void handleExtendShot(shotId)}
          onRenderAct={handleRenderAct}
          onRenderFullFilm={handleRenderFullFilm}
          onStopQueue={handleStopQueue}
          onExportMp4={() => void handleExportMp4()}
          onDismissError={() => setErrorMessage(null)}
        />

        {/* Editorial Film Monograph Metadata Strip */}
        <div className="mt-6 pb-8 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#9D978B]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[#EAE4D7] font-medium">
              A Song of Dreaming of Mount Tianmu
            </span>
            <span aria-hidden="true">·</span>
            <span>Original Poem by Li Bai (Tang Dynasty)</span>
            <span aria-hidden="true">·</span>
            <span className="font-timecode">
              {formatTimecode(FILM_DURATION_SECONDS)} Runtime
            </span>
          </div>
          <div className="flex items-center gap-x-3 text-xs text-[#8C867A]">
            <span>Photorealistic CGI Video (720p MP4)</span>
            <span aria-hidden="true">·</span>
            <span>Lyria Pro Chinese Orchestra</span>
          </div>
        </div>

        {/* 6-Act Chapters & 24-Shot Index */}
        <ChaptersSection
          currentActIndex={playback.act.index}
          currentShotId={playback.shot.id}
          manifest={manifest}
          busyKey={busyKey}
          queueActive={queue.active}
          onJumpToTime={handleJumpAndPlay}
          onRenderShot={(shotId) => void handleRenderShot(shotId, true)}
          onExtendShot={(shotId) => void handleExtendShot(shotId)}
          onRenderAct={handleRenderAct}
        />

        {/* Synchronized Complete Poem & Literary Annotations */}
        <PoemSection
          activeSubtitleId={playback.activeSubtitle?.id ?? null}
          onJumpToTime={handleJumpAndPlay}
        />

        {/* Traditional Chinese Orchestral Score & Live Ensemble */}
        <ScoreSection
          currentActIndex={playback.act.index}
          isPlaying={isPlaying}
          instrumentLevels={instrumentLevels}
          manifest={manifest}
          busyKey={busyKey}
          queueActive={queue.active}
          onPlayMovement={handleJumpAndPlay}
          onComposeScore={(actIndex) => void handleComposeScore(actIndex)}
        />
      </main>

      <footer className="border-t border-[#181B22] py-10 px-5 sm:px-8">
        <div className="max-w-[1240px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#807A6E]">
          <div>
            <span className="font-serif-sc text-sm text-[#D6D0C3] mr-2">
              梦游天姥吟留别
            </span>
            <span>· Classical Tang Literary Cinema Adaptation</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#screening" className="hover:text-[#E5DFD2] transition-colors">
              Back to Screening
            </a>
            <a href="#studio" className="hover:text-[#E5DFD2] transition-colors">
              Production Studio
            </a>
            <a href="#chapters" className="hover:text-[#E5DFD2] transition-colors">
              Chapters
            </a>
            <a href="#poem" className="hover:text-[#E5DFD2] transition-colors">
              Poem
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
