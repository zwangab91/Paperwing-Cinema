import {
  CREDITS_START_SECONDS,
  FILM_ACTS,
  FILM_DURATION_SECONDS,
  FILM_SHOTS,
  SCORE_MOVEMENTS,
  type CameraKeyframe,
  type FilmAct,
  type FilmShot,
  type LightingGrade,
  type ScoreMovement,
  type SubtitleCue,
} from './scriptData';

export interface PlaybackState {
  time: number;
  progress: number;
  act: FilmAct;
  shot: FilmShot;
  previousShot: FilmShot | null;
  shotProgress: number;
  /** 0..1 opacity of the incoming shot during its transition window (1 = fully settled). */
  transitionAlpha: number;
  /** 0..1 black curtain opacity for fade_black transitions. */
  fadeBlackAlpha: number;
  /** 0..1 intense white-blue flash for thunder/portal shockwaves. */
  flashAlpha: number;
  /** Normalized camera shake amplitude in [0, 1] for thunder impact. */
  shakeIntensity: number;
  camera: CameraKeyframe;
  lighting: LightingGrade;
  activeSubtitle: SubtitleCue | null;
  isCredits: boolean;
  creditsProgress: number;
}

export function clampTime(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.max(0, Math.min(FILM_DURATION_SECONDS, seconds));
}

export function formatTimecode(seconds: number): string {
  const safe = Math.floor(clampTime(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getShotAtTime(seconds: number): {
  shot: FilmShot;
  index: number;
} {
  const t = clampTime(seconds);
  for (let i = 0; i < FILM_SHOTS.length; i += 1) {
    const shot = FILM_SHOTS[i];
    if (t >= shot.startTime && t < shot.endTime) {
      return { shot, index: i };
    }
  }
  const lastIndex = FILM_SHOTS.length - 1;
  return { shot: FILM_SHOTS[lastIndex], index: lastIndex };
}

export function getActAtTime(seconds: number): FilmAct {
  const t = clampTime(seconds);
  for (let i = 0; i < FILM_ACTS.length; i += 1) {
    const act = FILM_ACTS[i];
    if (t >= act.startTime && t < act.endTime) {
      return act;
    }
  }
  return FILM_ACTS[FILM_ACTS.length - 1];
}

export function getScoreMovementAtTime(seconds: number): {
  movement: ScoreMovement;
  movementProgress: number;
  intensity: number;
} {
  const t = clampTime(seconds);
  let movement = SCORE_MOVEMENTS[SCORE_MOVEMENTS.length - 1];
  for (let i = 0; i < SCORE_MOVEMENTS.length; i += 1) {
    const m = SCORE_MOVEMENTS[i];
    if (t >= m.startTime && t < m.endTime) {
      movement = m;
      break;
    }
  }
  const span = Math.max(1, movement.endTime - movement.startTime);
  const movementProgress = Math.max(
    0,
    Math.min(1, (t - movement.startTime) / span)
  );

  // Subtle dynamic arch within each movement, with gentle fade out during final 12 seconds of credits
  let intensity = 0.62 + 0.34 * Math.sin(movementProgress * Math.PI);
  if (t >= FILM_DURATION_SECONDS - 14) {
    const fadeOut = Math.max(0, (FILM_DURATION_SECONDS - t) / 14);
    intensity *= fadeOut;
  } else if (t < 4) {
    intensity *= Math.max(0.15, t / 4);
  }

  return {
    movement,
    movementProgress,
    intensity: Math.max(0, Math.min(1, intensity)),
  };
}

export function getPlaybackStateAtTime(seconds: number): PlaybackState {
  const time = clampTime(seconds);
  const { shot, index } = getShotAtTime(time);
  const previousShot = index > 0 ? FILM_SHOTS[index - 1] : null;
  const act = FILM_ACTS[shot.actIndex] ?? getActAtTime(time);

  const shotDuration = Math.max(0.001, shot.endTime - shot.startTime);
  const elapsed = Math.max(0, time - shot.startTime);
  const remaining = Math.max(0, shot.endTime - time);
  const shotProgress = Math.max(0, Math.min(1, elapsed / shotDuration));
  const eased = easeInOutSine(shotProgress);

  const camera: CameraKeyframe = {
    scale: lerp(shot.cameraStart.scale, shot.cameraEnd.scale, eased),
    panX: lerp(shot.cameraStart.panX, shot.cameraEnd.panX, eased),
    panY: lerp(shot.cameraStart.panY, shot.cameraEnd.panY, eased),
    rotateDeg: lerp(shot.cameraStart.rotateDeg, shot.cameraEnd.rotateDeg, eased),
  };

  // Transition math
  const transitionWindow = 2.2;
  let transitionAlpha = 1;
  let fadeBlackAlpha = 0;
  let flashAlpha = 0;
  let shakeIntensity = 0;

  if (shot.transitionIn === 'cross_dissolve' && elapsed < transitionWindow) {
    transitionAlpha = easeInOutSine(elapsed / transitionWindow);
  } else if (shot.transitionIn === 'fade_black') {
    if (elapsed < 1.8) {
      fadeBlackAlpha = 1 - easeInOutSine(elapsed / 1.8);
    }
  } else if (shot.transitionIn === 'flash_cut' && elapsed < 1.1) {
    flashAlpha = Math.max(flashAlpha, (1 - elapsed / 1.1) * 0.85);
  }

  // Dip to black at end of act when next shot uses fade_black, or at film end
  const nextShot = index < FILM_SHOTS.length - 1 ? FILM_SHOTS[index + 1] : null;
  if (nextShot?.transitionIn === 'fade_black' && remaining < 1.4) {
    fadeBlackAlpha = Math.max(fadeBlackAlpha, 1 - easeInOutSine(remaining / 1.4));
  }
  if (time > FILM_DURATION_SECONDS - 3.5) {
    const endFade = (time - (FILM_DURATION_SECONDS - 3.5)) / 3.5;
    fadeBlackAlpha = Math.max(fadeBlackAlpha, easeInOutSine(endFade));
  }

  // Thunder peak shockwave for Act IV lightning / cavern opening
  if (typeof shot.thunderPeakTime === 'number') {
    const dt = time - shot.thunderPeakTime;
    if (dt >= 0 && dt < 1.6) {
      // Primary lightning bolt flash + double flicker
      const primary = Math.exp(-dt * 4.5);
      const secondary =
        dt > 0.18 && dt < 0.45 ? Math.exp(-(dt - 0.18) * 14) * 0.65 : 0;
      flashAlpha = Math.max(flashAlpha, Math.min(0.92, primary * 0.85 + secondary));
      shakeIntensity = Math.max(0, Math.exp(-dt * 2.2));
    }
  }

  // Active subtitle cue lookup
  let activeSubtitle: SubtitleCue | null = null;
  for (const cue of shot.subtitleCues) {
    if (time >= cue.startTime && time <= cue.endTime) {
      activeSubtitle = cue;
      break;
    }
  }

  const isCredits = time >= CREDITS_START_SECONDS;
  const creditsProgress = isCredits
    ? Math.max(
        0,
        Math.min(
          1,
          (time - CREDITS_START_SECONDS) /
            (FILM_DURATION_SECONDS - CREDITS_START_SECONDS)
        )
      )
    : 0;

  return {
    time,
    progress: time / FILM_DURATION_SECONDS,
    act,
    shot,
    previousShot,
    shotProgress,
    transitionAlpha,
    fadeBlackAlpha,
    flashAlpha,
    shakeIntensity,
    camera,
    lighting: shot.lighting,
    activeSubtitle,
    isCredits,
    creditsProgress,
  };
}

export function getNextShotTime(currentTime: number): number {
  const t = clampTime(currentTime);
  for (const shot of FILM_SHOTS) {
    if (shot.startTime > t + 0.5) {
      return shot.startTime;
    }
  }
  return FILM_DURATION_SECONDS;
}

export function getPrevShotTime(currentTime: number): number {
  const t = clampTime(currentTime);
  const { index } = getShotAtTime(t);
  const currentShot = FILM_SHOTS[index];
  if (t - currentShot.startTime > 2.5) {
    return currentShot.startTime;
  }
  if (index > 0) {
    return FILM_SHOTS[index - 1].startTime;
  }
  return 0;
}
