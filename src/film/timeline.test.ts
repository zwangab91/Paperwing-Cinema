import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREDITS_START_SECONDS,
  FILM_ACTS,
  FILM_DURATION_SECONDS,
  FILM_SHOTS,
  POEM_VERSES,
  SCORE_MOVEMENTS,
} from './scriptData';
import {
  clampTime,
  formatTimecode,
  getNextShotTime,
  getPlaybackStateAtTime,
  getPrevShotTime,
  getScoreMovementAtTime,
} from './timeline';

test('film runtime is 10:15 (615s) within 10-15 minute target with 25s non-looping shots', () => {
  assert.equal(FILM_DURATION_SECONDS, 615);
  assert.equal(formatTimecode(FILM_DURATION_SECONDS), '10:15');
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(125.9), '02:05');
});

test('all 6 acts and 24 shots partition [0, 615] contiguously without gaps or overlaps', () => {
  assert.equal(FILM_ACTS.length, 6);
  assert.equal(FILM_SHOTS.length, 24);
  assert.equal(SCORE_MOVEMENTS.length, 6);

  assert.equal(FILM_ACTS[0].startTime, 0);
  assert.equal(FILM_ACTS[FILM_ACTS.length - 1].endTime, FILM_DURATION_SECONDS);
  for (let i = 1; i < FILM_ACTS.length; i += 1) {
    assert.equal(FILM_ACTS[i].startTime, FILM_ACTS[i - 1].endTime);
  }

  assert.equal(FILM_SHOTS[0].startTime, 0);
  assert.equal(
    FILM_SHOTS[FILM_SHOTS.length - 1].endTime,
    FILM_DURATION_SECONDS
  );
  for (let i = 1; i < FILM_SHOTS.length; i += 1) {
    assert.equal(FILM_SHOTS[i].startTime, FILM_SHOTS[i - 1].endTime);
    assert.ok(FILM_SHOTS[i].endTime > FILM_SHOTS[i].startTime);
  }
});

test('complete poem 梦游天姥吟留别 verses are ordered and include iconic opening and closing lines', () => {
  assert.ok(POEM_VERSES.length >= 20);
  assert.ok(POEM_VERSES[0].zh.includes('海客谈瀛洲'));
  assert.ok(
    POEM_VERSES[POEM_VERSES.length - 1].zh.includes('安能摧眉折腰事权贵')
  );

  for (let i = 0; i < POEM_VERSES.length; i += 1) {
    const cue = POEM_VERSES[i];
    assert.ok(cue.startTime >= 0 && cue.endTime <= FILM_DURATION_SECONDS);
    assert.ok(cue.endTime > cue.startTime);
    if (i > 0) {
      assert.ok(cue.startTime >= POEM_VERSES[i - 1].endTime);
    }
  }
});

test('playback state resolves camera interpolation, thunder peak, subtitles, and credits accurately', () => {
  const startState = getPlaybackStateAtTime(0);
  assert.equal(startState.act.index, 0);
  assert.equal(startState.shot.id, 'shot-01');
  assert.equal(startState.fadeBlackAlpha, 1);

  const mirrorLakeState = getPlaybackStateAtTime(135);
  assert.equal(mirrorLakeState.act.index, 1);
  assert.equal(mirrorLakeState.activeSubtitle?.zh, '湖月照我影，送我至剡溪。');

  const thunderState = getPlaybackStateAtTime(353.6);
  assert.equal(thunderState.act.index, 3);
  assert.ok(thunderState.flashAlpha > 0.5);
  assert.ok(thunderState.shakeIntensity > 0.5);

  const creditsState = getPlaybackStateAtTime(CREDITS_START_SECONDS + 10);
  assert.equal(creditsState.isCredits, true);
  assert.ok(creditsState.creditsProgress > 0 && creditsState.creditsProgress < 1);
});

test('next/prev shot stepping and score movements behave reliably at boundaries', () => {
  assert.equal(clampTime(-50), 0);
  assert.equal(clampTime(9999), FILM_DURATION_SECONDS);

  assert.equal(getNextShotTime(0), 25);
  assert.equal(getPrevShotTime(26), 0);
  assert.equal(getPrevShotTime(32), 25);

  for (const t of [0, 100, 200, 300, 400, 500, 614]) {
    const score = getScoreMovementAtTime(t);
    assert.ok(score.movement.scaleSemitones.length >= 5);
    assert.ok(score.movement.bpm >= 50 && score.movement.bpm <= 120);
    assert.ok(score.intensity >= 0 && score.intensity <= 1);
  }
});

test('mediaClient helpers compute production stats and loop video local time cleanly', async () => {
  const {
    EMPTY_MANIFEST,
    computeProductionStats,
    formatFileSize,
    resolveVideoLocalTime,
  } = await import('./mediaClient.ts');

  const emptyStats = computeProductionStats(EMPTY_MANIFEST);
  assert.equal(emptyStats.renderedVideos, 0);
  assert.equal(emptyStats.totalVideos, 24);
  assert.equal(emptyStats.totalScores, 6);
  assert.equal(emptyStats.completionPercent, 0);

  const partialStats = computeProductionStats({
    ...EMPTY_MANIFEST,
    videos: {
      'shot-01': {
        url: '/media/videos/shot-01.mp4',
        extended: true,
        canExtend: false,
        durationSeconds: 25,
        sizeBytes: 4_500_000,
        updatedAt: '2026-01-01T00:00:00Z',
      },
    },
    scores: {
      0: {
        url: '/media/scores/act-0.mp3',
        mimeType: 'audio/mpeg',
        sizeBytes: 2_100_000,
        updatedAt: '2026-01-01T00:00:00Z',
      },
    },
  });
  assert.equal(partialStats.renderedVideos, 1);
  assert.equal(partialStats.extendedVideos, 1);
  assert.equal(partialStats.renderedScores, 1);
  assert.equal(partialStats.totalRenderedVideoSeconds, 25);
  assert.ok(partialStats.completionPercent > 0);

  // 25s rendered shot clamps cleanly at tail without wrapping back to 0
  assert.equal(resolveVideoLocalTime(0, 0, 25), 0);
  assert.equal(resolveVideoLocalTime(24.98, 0, 25), 24.96);
  // Shorter 15s clip inside a longer window still loops cleanly
  assert.equal(resolveVideoLocalTime(30, 30, 15), 0);
  assert.equal(resolveVideoLocalTime(42, 30, 15), 12);
  assert.equal(resolveVideoLocalTime(47, 30, 15), 2);
  assert.equal(formatFileSize(1_572_864), '1.5 MB');
  assert.equal(formatFileSize(4096), '4 KB');
});

