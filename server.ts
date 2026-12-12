import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { GoogleGenAI } from '@google/genai';
import { FILM_ACTS, FILM_SHOTS, POEM_VERSES } from './src/film/scriptData.ts';
import {
  ACT_SCORE_PROMPTS,
  NARRATION_STYLE_BY_ACT,
  PLATE_DISK_FILES,
  SHOT_VIDEO_PROMPTS,
} from './src/film/productionPrompts.ts';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const MEDIA_ROOT = path.resolve(ROOT_DIR, 'generated_media');
const VIDEOS_DIR = path.join(MEDIA_ROOT, 'videos');
const SCORES_DIR = path.join(MEDIA_ROOT, 'scores');
const NARRATION_DIR = path.join(MEDIA_ROOT, 'narration');
const EXPORTS_DIR = path.join(MEDIA_ROOT, 'exports');
const VIDEO_META_PATH = path.join(VIDEOS_DIR, 'meta.json');

for (const dir of [MEDIA_ROOT, VIDEOS_DIR, SCORES_DIR, NARRATION_DIR, EXPORTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

interface VideoMetaEntry {
  shotId: string;
  interactionId: string | null;
  extended: boolean;
  durationSeconds: number;
  updatedAt: string;
}

interface ActiveJob {
  id: string;
  kind: 'video' | 'extend' | 'score' | 'narration' | 'export';
  label: string;
  status: 'running' | 'error';
  message: string;
  startedAt: string;
}

const activeJobs = new Map<string, ActiveJob>();

let cachedApiKey = '';
let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getGeminiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please select a billing-enabled API key in Settings > Secrets.'
    );
  }
  if (!cachedAi || !cachedTtsAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsAi = cachedAi;
  }
  return { ai: cachedAi, ttsAi: cachedTtsAi };
}

function readVideoMeta(): Record<string, VideoMetaEntry> {
  try {
    if (!fs.existsSync(VIDEO_META_PATH)) return {};
    return JSON.parse(fs.readFileSync(VIDEO_META_PATH, 'utf-8')) as Record<
      string,
      VideoMetaEntry
    >;
  } catch {
    return {};
  }
}

function writeVideoMeta(meta: Record<string, VideoMetaEntry>): void {
  fs.writeFileSync(VIDEO_META_PATH, JSON.stringify(meta, null, 2), 'utf-8');
}

function readPlateBase64(plateKey: keyof typeof PLATE_DISK_FILES): string {
  const rel = PLATE_DISK_FILES[plateKey];
  const abs = path.resolve(ROOT_DIR, rel);
  if (!fs.existsSync(abs)) {
    throw new Error(`Reference CGI plate missing: ${rel}`);
  }
  return fs.readFileSync(abs).toString('base64');
}

async function extractTailFrameBase64(prevShotId: string): Promise<string | null> {
  const prevPath = path.join(VIDEOS_DIR, `${prevShotId}.mp4`);
  if (!fs.existsSync(prevPath)) return null;
  try {
    const tmpJpg = path.join(VIDEOS_DIR, `${prevShotId}.tail.jpg`);
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-sseof',
        '-0.18',
        '-i',
        prevPath,
        '-frames:v',
        '1',
        '-q:v',
        '2',
        tmpJpg,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    if (!fs.existsSync(tmpJpg)) return null;
    const b64 = fs.readFileSync(tmpJpg).toString('base64');
    fs.rmSync(tmpJpg, { force: true });
    return b64;
  } catch {
    return null;
  }
}

async function extractVideoBuffer(
  interaction: {
    output_video?: { data?: string; uri?: string; mime_type?: string } | null;
    steps?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        data?: string;
        uri?: string;
        mime_type?: string;
      }>;
    }>;
  },
  apiKey: string
): Promise<Buffer> {
  let videoPart = interaction.output_video ?? null;
  if (!videoPart && Array.isArray(interaction.steps)) {
    for (const step of interaction.steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        const found = step.content.find((c) => c.type === 'video');
        if (found) {
          videoPart = found;
        }
      }
    }
  }
  if (!videoPart) {
    throw new Error(
      'The video model completed without returning a video payload.'
    );
  }
  if (videoPart.data) {
    return Buffer.from(videoPart.data, 'base64');
  }
  if (videoPart.uri) {
    const res = await fetch(videoPart.uri, {
      headers: { 'x-goog-api-key': apiKey },
    });
    if (!res.ok) {
      throw new Error(`Failed to download generated video (${res.status}).`);
    }
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }
  throw new Error('Generated video contained neither inline data nor a URI.');
}

async function probeDurationSeconds(filePath: string, fallback: number): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const parsed = Number.parseFloat(stdout.trim());
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 10) / 10 : fallback;
  } catch {
    return fallback;
  }
}

async function concatTwoVideos(
  part1Path: string,
  part2Path: string,
  outputPath: string
): Promise<void> {
  const tmpOut = `${outputPath}.tmp.mp4`;
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-i',
      part1Path,
      '-i',
      part2Path,
      '-filter_complex',
      '[0:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v0];[1:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v1];[v0][v1]concat=n=2:v=1:a=0[vout]',
      '-map',
      '[vout]',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      tmpOut,
    ],
    { maxBuffer: 20 * 1024 * 1024 }
  );
  fs.renameSync(tmpOut, outputPath);
}

/**
 * Gemini Omni Flash multi-turn extension returns the COMPLETE stitched video (e.g. 25s)
 * rather than only the 10s delta. Save directly if already full-length; only concat if delta-only.
 */
async function finalizeExtendedVideo(
  part1Path: string,
  part2Path: string,
  finalPath: string
): Promise<number> {
  const part1Dur = await probeDurationSeconds(part1Path, 15);
  const part2Dur = await probeDurationSeconds(part2Path, 25);
  if (part2Dur >= part1Dur + 4) {
    fs.renameSync(part2Path, finalPath);
    if (part1Path !== finalPath) {
      fs.rmSync(part1Path, { force: true });
    }
    return part2Dur;
  }
  await concatTwoVideos(part1Path, part2Path, finalPath);
  if (part1Path !== finalPath) {
    fs.rmSync(part1Path, { force: true });
  }
  fs.rmSync(part2Path, { force: true });
  return probeDurationSeconds(finalPath, part1Dur + part2Dur);
}

function buildManifest() {
  const videoMeta = readVideoMeta();
  const videos: Record<
    string,
    {
      url: string;
      extended: boolean;
      canExtend: boolean;
      durationSeconds: number;
      sizeBytes: number;
      updatedAt: string;
    }
  > = {};

  for (const shot of FILM_SHOTS) {
    const filePath = path.join(VIDEOS_DIR, `${shot.id}.mp4`);
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      const entry = videoMeta[shot.id];
      videos[shot.id] = {
        url: `/media/videos/${shot.id}.mp4?v=${Math.floor(stat.mtimeMs)}`,
        extended: Boolean(entry?.extended),
        canExtend: Boolean(entry?.interactionId) && !entry?.extended,
        durationSeconds: entry?.durationSeconds ?? 15,
        sizeBytes: stat.size,
        updatedAt: entry?.updatedAt ?? stat.mtime.toISOString(),
      };
    }
  }

  const scores: Record<
    number,
    { url: string; mimeType: string; sizeBytes: number; updatedAt: string }
  > = {};
  for (const act of FILM_ACTS) {
    for (const ext of ['mp3', 'wav']) {
      const filePath = path.join(SCORES_DIR, `act-${act.index}.${ext}`);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        scores[act.index] = {
          url: `/media/scores/act-${act.index}.${ext}?v=${Math.floor(stat.mtimeMs)}`,
          mimeType: ext === 'mp3' ? 'audio/mpeg' : 'audio/wav',
          sizeBytes: stat.size,
          updatedAt: stat.mtime.toISOString(),
        };
        break;
      }
    }
  }

  const narration: Record<
    string,
    { url: string; sizeBytes: number; updatedAt: string }
  > = {};
  for (const cue of POEM_VERSES) {
    const filePath = path.join(NARRATION_DIR, `${cue.id}.wav`);
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      narration[cue.id] = {
        url: `/media/narration/${cue.id}.wav?v=${Math.floor(stat.mtimeMs)}`,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
      };
    }
  }

  let exportFile: {
    url: string;
    sizeBytes: number;
    updatedAt: string;
  } | null = null;
  const exportPath = path.join(EXPORTS_DIR, 'dream-of-mount-tianmu.mp4');
  if (fs.existsSync(exportPath)) {
    const stat = fs.statSync(exportPath);
    exportFile = {
      url: `/media/exports/dream-of-mount-tianmu.mp4?v=${Math.floor(stat.mtimeMs)}`,
      sizeBytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
    };
  }

  return {
    videos,
    scores,
    narration,
    exportFile,
    activeJobs: Object.fromEntries(activeJobs.entries()),
  };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'API key permission denied or invalid. Please check your billing-enabled GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'API quota or rate limit reached. Please ensure a billing-enabled API key is selected in Settings > Secrets or retry shortly.',
    };
  }
  return { status: 500, message: raw };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Serve generated videos, orchestral scores, narration, and exported MP4 with byte-range streaming
  app.use('/media', express.static(MEDIA_ROOT));

  app.get('/api/film/manifest', (_req, res) => {
    res.json(buildManifest());
  });

  // 1. Render a real 15s (or seamless 25s extended) photorealistic CGI video clip via gemini-omni-1.2-flash
  //    Automatically chains from the previous shot's exact tail frame when within the same Act for seamless coherence!
  app.post('/api/film/render-shot', async (req, res) => {
    const shotId = typeof req.body?.shotId === 'string' ? req.body.shotId : '';
    const shouldExtend = Boolean(req.body?.extend);
    const shotIdx = FILM_SHOTS.findIndex((s) => s.id === shotId);
    const shot = shotIdx >= 0 ? FILM_SHOTS[shotIdx] : undefined;
    if (!shot) {
      res.status(400).json({ error: `Unknown shotId: ${shotId}` });
      return;
    }

    const jobKey = `video:${shot.id}`;
    if (activeJobs.get(jobKey)?.status === 'running') {
      res.status(409).json({ error: `Shot ${shot.shotNumber} is already rendering.` });
      return;
    }

    activeJobs.set(jobKey, {
      id: jobKey,
      kind: 'video',
      label: `Shot ${String(shot.shotNumber).padStart(2, '0')} · ${shot.titleZh}`,
      status: 'running',
      message: shouldExtend
        ? 'Generating coherent 25s CGI video (15s + 10s seamless extension)...'
        : 'Generating coherent 15s photorealistic CGI video...',
      startedAt: new Date().toISOString(),
    });

    try {
      const { ai } = getGeminiClients();
      const apiKey = process.env.GEMINI_API_KEY ?? '';
      const plateBase64 = readPlateBase64(shot.plateKey);
      const promptSpec = SHOT_VIDEO_PROMPTS[shot.id];

      // Build visual continuity inputs: if chaining from previous shot & it exists, pass [prevTailFrame, actPlate]
      const inputParts: Array<
        | { type: 'image'; mime_type: 'image/jpeg'; data: string }
        | { type: 'text'; text: string }
      > = [];

      const prevShot = shotIdx > 0 ? FILM_SHOTS[shotIdx - 1] : null;
      let chainedTail: string | null = null;
      if (promptSpec.chainFromPrev && prevShot) {
        chainedTail = await extractTailFrameBase64(prevShot.id);
      }

      // Pass a SINGLE starting image so Omni Flash runs in 15s+10s image-to-video mode
      // (2 images triggers 10s-max start/end interpolation). Chained shots start directly
      // from the exact final frame of the previous shot for seamless visual continuity!
      inputParts.push({
        type: 'image',
        mime_type: 'image/jpeg',
        data: chainedTail ?? plateBase64,
      });

      inputParts.push({
        type: 'text',
        text: promptSpec.prompt,
      });

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: inputParts,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: '16:9',
            duration: '15s',
            resolution: '720p',
          },
        },
        { timeout: 300_000 }
      );

      const part1Buf = await extractVideoBuffer(
        interaction as unknown as Parameters<typeof extractVideoBuffer>[0],
        apiKey
      );
      const finalPath = path.join(VIDEOS_DIR, `${shot.id}.mp4`);
      let finalInteractionId = interaction.id ?? null;
      let extended = false;
      let durationSeconds = 15;

      if (shouldExtend && finalInteractionId) {
        activeJobs.set(jobKey, {
          id: jobKey,
          kind: 'extend',
          label: `Shot ${String(shot.shotNumber).padStart(2, '0')} · ${shot.titleZh}`,
          status: 'running',
          message: 'Extending CGI shot seamlessly (+10s to 25s)...',
          startedAt: new Date().toISOString(),
        });

        const part1Path = path.join(VIDEOS_DIR, `${shot.id}.part1.mp4`);
        const part2Path = path.join(VIDEOS_DIR, `${shot.id}.part2.mp4`);
        fs.writeFileSync(part1Path, part1Buf);

        const extInteraction = await ai.interactions.create(
          {
            model: 'gemini-omni-1.2-flash',
            previous_interaction_id: finalInteractionId,
            input: promptSpec.extensionPrompt,
            background: false,
            store: true,
            stream: false,
            response_format: {
              type: 'video',
              duration: '10s',
            },
          },
          { timeout: 300_000 }
        );

        const part2Buf = await extractVideoBuffer(
          extInteraction as unknown as Parameters<typeof extractVideoBuffer>[0],
          apiKey
        );
        fs.writeFileSync(part2Path, part2Buf);
        durationSeconds = await finalizeExtendedVideo(part1Path, part2Path, finalPath);
        finalInteractionId = extInteraction.id ?? finalInteractionId;
        extended = true;
      } else {
        fs.writeFileSync(finalPath, part1Buf);
        durationSeconds = await probeDurationSeconds(finalPath, 15);
      }

      const meta = readVideoMeta();
      meta[shot.id] = {
        shotId: shot.id,
        interactionId: finalInteractionId,
        extended,
        durationSeconds,
        updatedAt: new Date().toISOString(),
      };
      writeVideoMeta(meta);
      activeJobs.delete(jobKey);

      res.json({
        ok: true,
        shotId: shot.id,
        chainedFromPrev: Boolean(chainedTail),
        durationSeconds,
        manifest: buildManifest(),
      });
    } catch (err) {
      activeJobs.delete(jobKey);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Extend an existing 15s CGI shot seamlessly to 25s via multi-turn previous_interaction_id
  app.post('/api/film/extend-shot', async (req, res) => {
    const shotId = typeof req.body?.shotId === 'string' ? req.body.shotId : '';
    const shot = FILM_SHOTS.find((s) => s.id === shotId);
    if (!shot) {
      res.status(400).json({ error: `Unknown shotId: ${shotId}` });
      return;
    }

    const meta = readVideoMeta();
    const entry = meta[shot.id];
    const existingPath = path.join(VIDEOS_DIR, `${shot.id}.mp4`);
    if (!entry?.interactionId || !fs.existsSync(existingPath)) {
      res.status(400).json({
        error: 'Render the base 15s CGI shot before extending it.',
      });
      return;
    }

    const jobKey = `video:${shot.id}`;
    if (activeJobs.get(jobKey)?.status === 'running') {
      res.status(409).json({ error: `Shot ${shot.shotNumber} is already processing.` });
      return;
    }

    activeJobs.set(jobKey, {
      id: jobKey,
      kind: 'extend',
      label: `Shot ${String(shot.shotNumber).padStart(2, '0')} · ${shot.titleZh}`,
      status: 'running',
      message: 'Extending CGI video seamlessly (+10s to 25s)...',
      startedAt: new Date().toISOString(),
    });

    try {
      const { ai } = getGeminiClients();
      const apiKey = process.env.GEMINI_API_KEY ?? '';
      const promptSpec = SHOT_VIDEO_PROMPTS[shot.id];

      const extInteraction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          previous_interaction_id: entry.interactionId,
          input: promptSpec.extensionPrompt,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            duration: '10s',
          },
        },
        { timeout: 300_000 }
      );

      const part2Buf = await extractVideoBuffer(
        extInteraction as unknown as Parameters<typeof extractVideoBuffer>[0],
        apiKey
      );
      const part2Path = path.join(VIDEOS_DIR, `${shot.id}.part2.mp4`);
      fs.writeFileSync(part2Path, part2Buf);
      const durationSeconds = await finalizeExtendedVideo(
        existingPath,
        part2Path,
        existingPath
      );

      meta[shot.id] = {
        shotId: shot.id,
        interactionId: extInteraction.id ?? entry.interactionId,
        extended: true,
        durationSeconds,
        updatedAt: new Date().toISOString(),
      };
      writeVideoMeta(meta);
      activeJobs.delete(jobKey);

      res.json({
        ok: true,
        shotId: shot.id,
        durationSeconds,
        manifest: buildManifest(),
      });
    } catch (err) {
      activeJobs.delete(jobKey);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Compose a real full-length Traditional Chinese Orchestral movement via lyria-3-pro-preview
  app.post('/api/film/render-score', async (req, res) => {
    const actIndex = Number(req.body?.actIndex);
    const act = FILM_ACTS.find((a) => a.index === actIndex);
    if (!act) {
      res.status(400).json({ error: `Invalid actIndex: ${req.body?.actIndex}` });
      return;
    }

    const jobKey = `score:${act.index}`;
    if (activeJobs.get(jobKey)?.status === 'running') {
      res.status(409).json({ error: `${act.roman} score is already composing.` });
      return;
    }

    activeJobs.set(jobKey, {
      id: jobKey,
      kind: 'score',
      label: `${act.roman} Orchestral Score`,
      status: 'running',
      message: 'Composing traditional Chinese orchestral track with Lyria Pro...',
      startedAt: new Date().toISOString(),
    });

    try {
      const { ai } = getGeminiClients();
      const plateBase64 = readPlateBase64(act.plateKey);
      const scorePrompt = ACT_SCORE_PROMPTS[act.index];

      const responseStream = await ai.models.generateContentStream({
        model: 'lyria-3-pro-preview',
        contents: {
          parts: [
            { text: scorePrompt },
            { inlineData: { data: plateBase64, mimeType: 'image/jpeg' } },
          ],
        },
      });

      const chunks: Buffer[] = [];
      let mimeType = 'audio/mpeg';

      for await (const chunk of responseStream) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (chunks.length === 0 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            chunks.push(Buffer.from(part.inlineData.data, 'base64'));
          }
        }
      }

      if (chunks.length === 0) {
        throw new Error('Lyria Pro completed without returning audio data.');
      }

      const ext = mimeType.includes('wav') ? 'wav' : 'mp3';
      const otherExt = ext === 'mp3' ? 'wav' : 'mp3';
      fs.rmSync(path.join(SCORES_DIR, `act-${act.index}.${otherExt}`), {
        force: true,
      });

      const outPath = path.join(SCORES_DIR, `act-${act.index}.${ext}`);
      fs.writeFileSync(outPath, Buffer.concat(chunks));
      activeJobs.delete(jobKey);

      res.json({
        ok: true,
        actIndex: act.index,
        manifest: buildManifest(),
      });
    } catch (err) {
      activeJobs.delete(jobKey);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Record studio-quality Mandarin classical poetry recitation via gemini-3.8-flash-tts
  app.post('/api/film/render-narration', async (req, res) => {
    const cueId = typeof req.body?.cueId === 'string' ? req.body.cueId : '';
    const cue = POEM_VERSES.find((c) => c.id === cueId);
    if (!cue) {
      res.status(400).json({ error: `Unknown cueId: ${cueId}` });
      return;
    }

    const jobKey = `narration:${cue.id}`;
    if (activeJobs.get(jobKey)?.status === 'running') {
      res.status(409).json({ error: `Narration ${cue.id} is already recording.` });
      return;
    }

    activeJobs.set(jobKey, {
      id: jobKey,
      kind: 'narration',
      label: `Recitation · ${cue.zh.slice(0, 8)}`,
      status: 'running',
      message: 'Recording Mandarin classical poetry recitation...',
      startedAt: new Date().toISOString(),
    });

    try {
      const { ttsAi } = getGeminiClients();
      const style = NARRATION_STYLE_BY_ACT[cue.actIndex] ?? NARRATION_STYLE_BY_ACT[0];

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cue.zh,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Gemini TTS completed without returning WAV audio.');
      }

      const outPath = path.join(NARRATION_DIR, `${cue.id}.wav`);
      fs.writeFileSync(outPath, Buffer.from(base64Audio, 'base64'));
      activeJobs.delete(jobKey);

      res.json({
        ok: true,
        cueId: cue.id,
        manifest: buildManifest(),
      });
    } catch (err) {
      activeJobs.delete(jobKey);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Assemble seamless feature film MP4 using smooth xfade video dissolves,
  //    acrossfade Lyria Pro orchestral movements, and timed Mandarin poetry narration!
  app.post('/api/film/export-mp4', async (_req, res) => {
    const renderedShots = FILM_SHOTS.filter((s) =>
      fs.existsSync(path.join(VIDEOS_DIR, `${s.id}.mp4`))
    );
    if (renderedShots.length === 0) {
      res.status(400).json({
        error: 'Render at least one CGI video shot before exporting an MP4 film.',
      });
      return;
    }

    const jobKey = 'export:mp4';
    if (activeJobs.get(jobKey)?.status === 'running') {
      res.status(409).json({ error: 'MP4 export is already in progress.' });
      return;
    }

    activeJobs.set(jobKey, {
      id: jobKey,
      kind: 'export',
      label: 'Assemble Seamless MP4 Feature',
      status: 'running',
      message: `Blending ${renderedShots.length} CGI shot(s) with smooth dissolves and orchestral crossfades...`,
      startedAt: new Date().toISOString(),
    });

    try {
      const exportPath = path.join(EXPORTS_DIR, 'dream-of-mount-tianmu.mp4');
      const tmpPath = path.join(EXPORTS_DIR, 'dream-of-mount-tianmu.tmp.mp4');

      // Probe real durations of every rendered shot so xfade offsets are frame-accurate
      const shotDurations: number[] = [];
      for (const shot of renderedShots) {
        const d = await probeDurationSeconds(
          path.join(VIDEOS_DIR, `${shot.id}.mp4`),
          25
        );
        shotDurations.push(d);
      }

      // Gentle 1.07x epic cinema pacing when full film (>= 20 shots) so xfade overlaps still yield >10:00 runtime
      const paceFactor = renderedShots.length >= 20 ? 1.07 : 1.0;

      const inputs: string[] = [];
      const filterParts: string[] = [];

      // Normalize all video inputs cleanly to 1280x720 24fps yuv420p
      const effectiveDurations: number[] = [];
      renderedShots.forEach((shot, i) => {
        inputs.push('-i', path.join(VIDEOS_DIR, `${shot.id}.mp4`));
        const effDur = shotDurations[i] * paceFactor;
        effectiveDurations.push(effDur);
        const ptsFilter =
          paceFactor !== 1.0 ? `,setpts=${paceFactor.toFixed(3)}*PTS` : '';
        filterParts.push(
          `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,format=yuv420p${ptsFilter}[v${i}]`
        );
      });

      // Chain smooth xfade video cross-dissolves across all shots (zero abrupt jump cuts!)
      let currentVideoLabel = '[v0]';
      let timelineCursor = effectiveDurations[0];
      const shotStartOffsets: Record<string, number> = {
        [renderedShots[0].id]: 0,
      };

      for (let i = 1; i < renderedShots.length; i += 1) {
        const shot = renderedShots[i];
        const spec = SHOT_VIDEO_PROMPTS[shot.id];
        const transDur = Math.min(
          spec?.transitionDuration ?? 1.5,
          effectiveDurations[i - 1] * 0.35,
          effectiveDurations[i] * 0.35
        );
        const transition = spec?.transitionStyle ?? 'dissolve';
        const offset = Math.max(0.1, timelineCursor - transDur);
        shotStartOffsets[shot.id] = offset;
        const outLabel = i === renderedShots.length - 1 ? '[vxf]' : `[vx${i}]`;
        filterParts.push(
          `${currentVideoLabel}[v${i}]xfade=transition=${transition}:duration=${transDur.toFixed(2)}:offset=${offset.toFixed(2)}${outLabel}`
        );
        currentVideoLabel = outLabel;
        timelineCursor = offset + effectiveDurations[i];
      }

      // Apply theatrical fade-in from black at start and graceful fade-out to black at end
      const fadeOutStart = Math.max(0, timelineCursor - 3.0);
      filterParts.push(
        `${currentVideoLabel}fade=t=in:st=0:d=1.6,fade=t=out:st=${fadeOutStart.toFixed(2)}:d=2.8[vout]`
      );

      // Collect available Lyria Pro orchestral scores
      const availableScores: Array<{ actIndex: number; filePath: string; duration: number }> = [];
      for (const act of FILM_ACTS) {
        for (const ext of ['mp3', 'wav']) {
          const p = path.join(SCORES_DIR, `act-${act.index}.${ext}`);
          if (fs.existsSync(p)) {
            const d = await probeDurationSeconds(p, 110);
            availableScores.push({ actIndex: act.index, filePath: p, duration: d });
            break;
          }
        }
      }

      // Collect available Gemini TTS Mandarin poetry narrations for shots present in this export
      const availableNarrations: Array<{ cueId: string; filePath: string; delayMs: number }> = [];
      for (const shot of renderedShots) {
        const shotExportStart = shotStartOffsets[shot.id] ?? 0;
        for (const cue of shot.subtitleCues) {
          const p = path.join(NARRATION_DIR, `${cue.id}.wav`);
          if (fs.existsSync(p)) {
            const relativeOffset = Math.max(1.2, (cue.startTime - shot.startTime) * paceFactor);
            const delayMs = Math.round((shotExportStart + relativeOffset) * 1000);
            availableNarrations.push({ cueId: cue.id, filePath: p, delayMs });
          }
        }
      }

      let finalAudioLabel: string | null = null;
      let nextInputIdx = renderedShots.length;

      if (availableScores.length > 0) {
        // Compute target duration per act score from rendered shots in that act
        const scoreInputIndices: number[] = [];
        for (const sc of availableScores) {
          inputs.push('-i', sc.filePath);
          const idx = nextInputIdx++;
          scoreInputIndices.push(idx);
          const actShots = renderedShots.filter((s) => s.actIndex === sc.actIndex);
          const actSpan =
            actShots.length > 0
              ? actShots.reduce(
                  (sum, s) => sum + effectiveDurations[renderedShots.indexOf(s)],
                  0
                )
              : 100;
          // Trim/loop gently to match act duration + 3.5s crossfade margin
          const targetDur = Math.max(10, actSpan + 3.5);
          filterParts.push(
            `[${idx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,aloop=loop=-1:size=2e+09,atrim=0:${targetDur.toFixed(2)},asetpts=PTS-STARTPTS,volume=0.72[sc${sc.actIndex}]`
          );
        }

        let currentScoreLabel = `[sc${availableScores[0].actIndex}]`;
        for (let i = 1; i < availableScores.length; i += 1) {
          const outLabel =
            i === availableScores.length - 1 ? '[music_bed]' : `[mx${i}]`;
          filterParts.push(
            `${currentScoreLabel}[sc${availableScores[i].actIndex}]acrossfade=d=3.5:c1=tri:c2=tri${outLabel}`
          );
          currentScoreLabel = outLabel;
        }
        if (availableScores.length === 1) {
          filterParts.push(`${currentScoreLabel}anull[music_bed]`);
        }
        finalAudioLabel = '[music_bed]';
      }

      // Mix timed Mandarin poetry narrations smoothly on top of the orchestral bed
      if (availableNarrations.length > 0) {
        const voiceLabels: string[] = [];
        for (let i = 0; i < availableNarrations.length; i += 1) {
          const nar = availableNarrations[i];
          inputs.push('-i', nar.filePath);
          const idx = nextInputIdx++;
          const label = `[nar${i}]`;
          filterParts.push(
            `[${idx}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=1.35,adelay=${nar.delayMs}|${nar.delayMs}${label}`
          );
          voiceLabels.push(label);
        }

        if (finalAudioLabel) {
          const allAudio = [finalAudioLabel, ...voiceLabels].join('');
          filterParts.push(
            `${allAudio}amix=inputs=${1 + voiceLabels.length}:duration=first:normalize=0,alimiter=limit=0.95[aout_raw]`
          );
        } else {
          filterParts.push(
            `${voiceLabels.join('')}amix=inputs=${voiceLabels.length}:duration=longest:normalize=0,alimiter=limit=0.95[aout_raw]`
          );
        }
        filterParts.push(
          `[aout_raw]afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=3.0[aout]`
        );
        finalAudioLabel = '[aout]';
      } else if (finalAudioLabel) {
        filterParts.push(
          `${finalAudioLabel}afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=3.0[aout]`
        );
        finalAudioLabel = '[aout]';
      }

      // Write filter_complex to a temp script file so long 24-shot + 24-narration filtergraphs never hit argv limits
      const filterScriptPath = path.join(EXPORTS_DIR, 'export_filter.txt');
      fs.writeFileSync(filterScriptPath, filterParts.join(';\n'), 'utf-8');

      const ffmpegArgs = [
        '-y',
        ...inputs,
        '-filter_complex_script',
        filterScriptPath,
        '-map',
        '[vout]',
        ...(finalAudioLabel ? ['-map', finalAudioLabel] : []),
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        ...(finalAudioLabel ? ['-c:a', 'aac', '-b:a', '192k'] : []),
        '-t',
        timelineCursor.toFixed(2),
        '-movflags',
        '+faststart',
        tmpPath,
      ];

      await execFileAsync('ffmpeg', ffmpegArgs, {
        maxBuffer: 80 * 1024 * 1024,
        timeout: 600_000,
      });

      fs.rmSync(filterScriptPath, { force: true });
      fs.renameSync(tmpPath, exportPath);
      activeJobs.delete(jobKey);

      const finalDuration = await probeDurationSeconds(exportPath, timelineCursor);

      res.json({
        ok: true,
        shotCount: renderedShots.length,
        durationSeconds: finalDuration,
        manifest: buildManifest(),
      });
    } catch (err) {
      activeJobs.delete(jobKey);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Mount Vite middleware in development, or serve static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dream of Mount Tianmu film server listening on http://localhost:${PORT}`);
  });
}

void startServer();
