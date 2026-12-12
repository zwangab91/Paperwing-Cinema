import { useEffect, useRef, useState } from 'react';
import {
  PLATE_ASSETS,
  type CameraKeyframe,
  type PlateKey,
  type VfxPreset,
} from '../film/scriptData';
import type { PlaybackState } from '../film/timeline';

interface FilmCanvasProps {
  playback: PlaybackState;
  isPlaying: boolean;
  hasStarted: boolean;
  prefersReducedMotion: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const PARTICLE_COUNT = 54;

function createSeededParticles(): Particle[] {
  const list: Particle[] = [];
  let seed = 74501; // 745 CE, year of Li Bai's poem
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    list.push({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.02,
      vy: (rand() - 0.5) * 0.02,
      size: 1 + rand() * 3.2,
      alpha: 0.18 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
    });
  }
  return list;
}

const CREDITS_LINES: Array<{ role: string; name: string }> = [
  { role: '原诗 · Original Poem', name: '李白 · Li Bai (Tang Dynasty, c. 745 CE)' },
  { role: '片名 · Film Title', name: '《梦游天姥吟留别》 · Dream of Mount Tianmu' },
  { role: '视觉呈现 · Photorealistic CGI Plates', name: 'Six 70mm Anamorphic Environmental Masters' },
  { role: '光影与运镜 · Cinematography & Lighting', name: '24 Choreographed Sequences · 2.39:1 Cinemascope' },
  { role: '民乐配乐 · Traditional Chinese Score', name: 'Six Modal Pentatonic Movements (Guqin · Xiao · Erhu · Pipa · Bianzhong · Tang Drum)' },
  { role: '献给 · Dedication', name: '且放白鹿青崖间，须行即骑访名山' },
];

export function FilmCanvas({
  playback,
  isPlaying,
  hasStarted,
  prefersReducedMotion,
}: FilmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<PlateKey, HTMLImageElement>>>({});
  const particlesRef = useRef<Particle[]>(createSeededParticles());
  const playbackRef = useRef<PlaybackState>(playback);
  playbackRef.current = playback;
  const [loadedCount, setLoadedCount] = useState(0);

  // Preload all 6 photorealistic CGI plates once
  useEffect(() => {
    let mounted = true;
    const keys = Object.keys(PLATE_ASSETS) as PlateKey[];
    keys.forEach((key) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      img.onload = () => {
        if (!mounted) return;
        imagesRef.current[key] = img;
        setLoadedCount((c) => c + 1);
      };
      img.src = PLATE_ASSETS[key];
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Draw frame whenever playback changes or images finish loading
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1280;
    const height = 720;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const state = playbackRef.current;
    const t = state.time;

    // Clear cinema frame
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, width, height);

    const drawPlate = (
      plateKey: PlateKey,
      camera: CameraKeyframe,
      alpha: number,
      shakeX: number,
      shakeY: number
    ) => {
      const img = imagesRef.current[plateKey];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      if (!img || !img.complete || img.naturalWidth === 0) {
        // Resilient atmospheric gradient fallback while plate loads
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#0E1520');
        grad.addColorStop(0.55, '#1B222C');
        grad.addColorStop(1, '#090B0E');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        return;
      }

      const scale = prefersReducedMotion ? 1.04 : camera.scale;
      const panX = prefersReducedMotion ? 0 : camera.panX;
      const panY = prefersReducedMotion ? 0 : camera.panY;
      const rotRad = prefersReducedMotion
        ? 0
        : (camera.rotateDeg * Math.PI) / 180;

      // Apply subtle filmic lighting grade
      const { brightness, contrast, saturate } = state.lighting;
      ctx.filter = `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)})`;

      ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
      ctx.rotate(rotRad);
      ctx.scale(scale, scale);

      // Cover aspect ratio preserving 16:9 image cleanly
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = width / height;
      let drawW = width;
      let drawH = height;
      if (imgAspect > canvasAspect) {
        drawW = height * imgAspect;
      } else {
        drawH = width / imgAspect;
      }

      // Limit pan offset so image edges never expose black voids
      const maxOffsetX = Math.max(0, (drawW * scale - width) / (2 * scale));
      const maxOffsetY = Math.max(0, (drawH * scale - height) / (2 * scale));
      const offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, -panX * drawW));
      const offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, -panY * drawH));

      ctx.drawImage(
        img,
        -drawW * 0.5 + offsetX,
        -drawH * 0.5 + offsetY,
        drawW,
        drawH
      );
      ctx.filter = 'none';
      ctx.restore();
    };

    // Camera tremor during thunderbolt strike
    const shakeAmp = prefersReducedMotion ? 0 : state.shakeIntensity * 14;
    const shakeX = shakeAmp * Math.sin(t * 68.3);
    const shakeY = shakeAmp * Math.cos(t * 53.7);

    // Cross-dissolve outgoing shot underneath incoming shot
    if (state.transitionAlpha < 0.995 && state.previousShot) {
      drawPlate(
        state.previousShot.plateKey,
        state.previousShot.cameraEnd,
        1,
        0,
        0
      );
      drawPlate(
        state.shot.plateKey,
        state.camera,
        state.transitionAlpha,
        shakeX,
        shakeY
      );
    } else {
      drawPlate(state.shot.plateKey, state.camera, 1, shakeX, shakeY);
    }

    // Color atmospheric tint glaze
    if (state.lighting.tintAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.lighting.tintAlpha;
      ctx.fillStyle = state.lighting.tintColor;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Procedural photorealistic atmospheric VFX per Act
    if (!prefersReducedMotion) {
      renderAtmosphericVfx(
        ctx,
        width,
        height,
        t,
        state.shot.vfxPreset,
        state.flashAlpha,
        particlesRef.current
      );
    }

    // Measured cinema vignette
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.24,
      width * 0.5,
      height * 0.5,
      width * 0.66
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(
      1,
      `rgba(4, 5, 7, ${Math.min(0.86, state.lighting.vignetteStrength)})`
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Lightning / Portal flash bloom
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha * 0.72;
      const flashGrad = ctx.createRadialGradient(
        width * 0.48,
        height * 0.35,
        20,
        width * 0.5,
        height * 0.5,
        width * 0.7
      );
      flashGrad.addColorStop(0, '#FFF8E8');
      flashGrad.addColorStop(0.45, '#B7D4FF');
      flashGrad.addColorStop(1, 'rgba(20, 35, 65, 0)');
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Rolling closing cinema credits during epilogue (11:25 -> 12:00)
    if (state.isCredits) {
      renderClosingCredits(ctx, width, height, state.creditsProgress);
    }

    // Fade-to-black curtain between Acts / at opening & end (only once playback has begun)
    if (hasStarted && state.fadeBlackAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.fadeBlackAlpha);
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Subtle 2.39:1 Cinemascope matte bars (top & bottom 52px on 720p canvas)
    const barHeight = 52;
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, width, barHeight);
    ctx.fillRect(0, height - barHeight, width, barHeight);
  }, [playback, isPlaying, hasStarted, loadedCount, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="film-canvas"
      data-act={playback.act.index + 1}
      data-shot={playback.shot.shotNumber}
      data-playing={isPlaying ? 'true' : 'false'}
      aria-label={`Film frame: ${playback.act.titleEn} — ${playback.shot.titleEn}`}
      className="block w-full h-full object-cover bg-[#050608]"
    />
  );
}

function renderAtmosphericVfx(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  preset: VfxPreset,
  flashAlpha: number,
  particles: Particle[]
): void {
  ctx.save();

  // 1. Volumetric drifting mist bands (present in sea, lake, clouds, storm)
  if (
    preset === 'sea_mist' ||
    preset === 'moon_ripples' ||
    preset === 'dawn_clouds' ||
    preset === 'storm_thunder'
  ) {
    const mistTint =
      preset === 'dawn_clouds'
        ? 'rgba(255, 232, 194, 0.075)'
        : preset === 'storm_thunder'
          ? 'rgba(155, 185, 215, 0.07)'
          : 'rgba(215, 226, 238, 0.065)';
    for (let i = 0; i < 4; i += 1) {
      const speed = 14 + i * 9;
      const cx = ((t * speed + i * 380) % (width + 640)) - 320;
      const cy = height * (0.58 + i * 0.09) + Math.sin(t * 0.35 + i) * 16;
      const rx = 380 + i * 80;
      const ry = 76 + i * 20;
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
      grad.addColorStop(0, mistTint);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Act II: Mirror Lake silver moonlight water glints & drifting fireflies
  if (preset === 'moon_ripples') {
    ctx.strokeStyle = 'rgba(220, 236, 255, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i += 1) {
      const y = height * 0.64 + i * 13;
      const waveX = width * 0.72 + Math.sin(t * 1.4 + i * 0.9) * 34;
      const len = 24 + Math.sin(t * 2.1 + i) * 18;
      ctx.globalAlpha = 0.14 + 0.14 * Math.sin(t * 2.5 + i * 1.3);
      ctx.beginPath();
      ctx.moveTo(waveX - len, y);
      ctx.lineTo(waveX + len, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Act III: Volumetric golden sunrise god rays
  if (preset === 'dawn_clouds') {
    ctx.globalCompositeOperation = 'screen';
    const sunX = width * 0.64;
    const sunY = height * 0.34;
    for (let i = 0; i < 3; i += 1) {
      const angle = 0.35 + i * 0.26 + Math.sin(t * 0.2 + i) * 0.03;
      const grad = ctx.createLinearGradient(
        sunX,
        sunY,
        sunX - Math.cos(angle) * 650,
        sunY + Math.sin(angle) * 650
      );
      grad.addColorStop(0, 'rgba(255, 206, 128, 0.12)');
      grad.addColorStop(1, 'rgba(255, 206, 128, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX - Math.cos(angle - 0.08) * 680, sunY + Math.sin(angle - 0.08) * 680);
      ctx.lineTo(sunX - Math.cos(angle + 0.08) * 680, sunY + Math.sin(angle + 0.08) * 680);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // 4. Act IV: Driving tempest rain streaks + jagged lightning bolt on peak
  if (preset === 'storm_thunder') {
    ctx.strokeStyle = 'rgba(205, 224, 245, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 65; i += 1) {
      const rx = ((i * 97 + t * 520) % (width + 180)) - 90;
      const ry = ((i * 71 + t * 980) % (height + 120)) - 60;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 34);
    }
    ctx.stroke();

    if (flashAlpha > 0.28) {
      ctx.strokeStyle = `rgba(236, 246, 255, ${Math.min(1, flashAlpha)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      let bx = width * 0.36;
      let by = 48;
      ctx.moveTo(bx, by);
      for (let seg = 0; seg < 7; seg += 1) {
        bx += Math.sin(t * 19 + seg * 2.1) * 28;
        by += 44;
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
  }

  // 5. Floating luminous particles (golden celestial embers, candle dust, sea spray)
  if (
    preset === 'celestial_gold' ||
    preset === 'dawn_embers' ||
    preset === 'dawn_clouds' ||
    preset === 'moon_ripples'
  ) {
    const color =
      preset === 'celestial_gold'
        ? '255, 222, 152'
        : preset === 'dawn_embers'
          ? '242, 198, 134'
          : preset === 'moon_ripples'
            ? '206, 230, 255'
            : '255, 238, 200';
    const driftSpeed = preset === 'celestial_gold' ? 0.018 : 0.008;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const px = ((p.x + t * driftSpeed * (0.4 + (i % 3) * 0.35)) % 1) * width;
      const py =
        ((p.y - t * driftSpeed * (preset === 'dawn_embers' ? 0.55 : 0.3) + 10) %
          1) *
        height;
      const twinkle = 0.45 + 0.55 * Math.sin(t * 1.9 + p.phase);
      ctx.fillStyle = `rgba(${color}, ${(p.alpha * twinkle * 0.52).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function renderClosingCredits(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  creditsProgress: number
): void {
  ctx.save();
  const scrollOffset = (0.88 - creditsProgress * 1.15) * height;
  ctx.textAlign = 'center';

  // Header calligraphy title
  const titleY = scrollOffset;
  ctx.fillStyle = 'rgba(243, 239, 230, 0.94)';
  ctx.font = '600 42px "Noto Serif SC", Georgia, serif';
  ctx.fillText('梦游天姥吟留别', width * 0.5, titleY);

  ctx.fillStyle = 'rgba(200, 162, 90, 0.9)';
  ctx.font = 'italic 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('A Song of Dreaming of Mount Tianmu', width * 0.5, titleY + 38);

  CREDITS_LINES.forEach((item, idx) => {
    const y = titleY + 115 + idx * 78;
    if (y < 60 || y > height - 56) return;
    ctx.fillStyle = 'rgba(180, 174, 164, 0.78)';
    ctx.font = '500 13px "Manrope", sans-serif';
    ctx.fillText(item.role, width * 0.5, y);

    ctx.fillStyle = 'rgba(243, 239, 230, 0.94)';
    ctx.font = '400 20px "Noto Serif SC", "Cormorant Garamond", serif';
    ctx.fillText(item.name, width * 0.5, y + 28);
  });

  ctx.restore();
}
