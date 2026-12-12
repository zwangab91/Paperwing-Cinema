import { Loader2, Music, Volume2 } from 'lucide-react';
import type { InstrumentLevels } from '../audio/chineseOrchestra';
import type { FilmManifest } from '../film/mediaClient';
import { SCORE_MOVEMENTS } from '../film/scriptData';
import { formatTimecode } from '../film/timeline';

interface ScoreSectionProps {
  currentActIndex: number;
  isPlaying: boolean;
  instrumentLevels: InstrumentLevels;
  manifest: FilmManifest;
  busyKey: string | null;
  queueActive: boolean;
  onPlayMovement: (startTime: number) => void;
  onComposeScore: (actIndex: number) => void;
}

const ENSEMBLE_VOICES: Array<{
  key: keyof InstrumentLevels;
  zh: string;
  en: string;
  role: string;
}> = [
  { key: 'guqin', zh: '古琴 / 古筝', en: 'Guqin & Guzheng', role: 'Plucked silk strings & water glissandi' },
  { key: 'xiao', zh: '洞箫 / 笛子', en: 'Xiao & Dizi', role: 'Bamboo woodwinds & dawn harmonics' },
  { key: 'erhu', zh: '二胡', en: 'Erhu', role: 'Bowed lyric lament & portamento' },
  { key: 'pipa', zh: '琵琶', en: 'Pipa', role: 'Mountain ascent & tempest tremolos' },
  { key: 'bianzhong', zh: '编钟', en: 'Bianzhong', role: 'Ceremonial bronze chimes & celestial aura' },
  { key: 'drum', zh: '堂鼓', en: 'Tang Drum', role: 'Thunderbolt percussion & ravine shockwaves' },
];

export function ScoreSection({
  currentActIndex,
  isPlaying,
  instrumentLevels,
  manifest,
  busyKey,
  queueActive,
  onPlayMovement,
  onComposeScore,
}: ScoreSectionProps) {
  const isGlobalBusy = queueActive || busyKey !== null;

  return (
    <section
      id="score"
      aria-labelledby="score-heading"
      className="pt-16 pb-20 border-t border-[#1A1D24]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs tracking-[0.18em] text-[#B8995C] mb-2">
            Lyria Pro Studio Orchestra & Real-Time Pentatonic Preview
          </p>
          <h2
            id="score-heading"
            className="font-serif-sc text-2xl sm:text-3xl font-semibold text-[#F5F1E8] text-balance"
          >
            传统民乐交响配乐 · Traditional Chinese Score
          </h2>
        </div>
        <p className="text-sm text-[#9D978B] max-w-md leading-relaxed">
          Compose studio-grade traditional Chinese orchestral movements with Lyria Pro for each act,
          automatically taking over from the live Web Audio preview during screening.
        </p>
      </div>

      {/* Live 6-Voice Traditional Orchestra Activity Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
        {ENSEMBLE_VOICES.map((voice) => {
          const activeMovement = SCORE_MOVEMENTS[currentActIndex] ?? SCORE_MOVEMENTS[0];
          const baseWeight = activeMovement.voiceMix[voice.key];
          const liveLevel = isPlaying
            ? Math.max(0.08, instrumentLevels[voice.key])
            : baseWeight * 0.35;

          return (
            <div
              key={voice.key}
              className="rounded-lg bg-[#0E1015] border border-[#1E2128] p-4 flex flex-col justify-between"
            >
              <div>
                <p className="font-serif-sc text-sm font-semibold text-[#F3EFE6]">
                  {voice.zh}
                </p>
                <p className="text-xs text-[#9D978B] mt-0.5">{voice.en}</p>
              </div>
              <div className="mt-4">
                <div className="h-1.5 w-full rounded-full bg-[#1C2029] overflow-hidden">
                  <div
                    style={{ width: `${Math.round(liveLevel * 100)}%` }}
                    className="h-full bg-gradient-to-r from-[#B83B2A] to-[#D9B672] transition-[width] duration-150"
                  />
                </div>
                <p className="text-[11px] text-[#7D776C] mt-2 leading-snug">
                  {voice.role}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 6 Orchestral Movements Editorial List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SCORE_MOVEMENTS.map((movement) => {
          const isCurrent = currentActIndex === movement.actIndex;
          const renderedScore = manifest.scores[movement.actIndex];
          const isComposingThis = busyKey === `score:${movement.actIndex}`;

          return (
            <div
              key={movement.roman}
              className={`rounded-xl p-5 sm:p-6 bg-[#0E1015] border transition-colors ${
                isCurrent ? 'border-[#C8A25A]/70' : 'border-[#1E2128]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#C8A25A]">
                    {movement.roman} ·{' '}
                    <span className="font-timecode">
                      {formatTimecode(movement.startTime)}–{formatTimecode(movement.endTime)}
                    </span>{' '}
                    · <span className="font-timecode">{movement.bpm} BPM</span>
                  </p>
                  <h3 className="font-serif-sc text-lg font-semibold text-[#F7F4EC] mt-1">
                    {movement.titleZh}
                  </h3>
                  <p className="font-editorial italic text-base text-[#CFC8B9]">
                    {movement.titleEn}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isGlobalBusy}
                    onClick={() => onComposeScore(movement.actIndex)}
                    aria-label={`Compose Lyria Pro orchestral score for ${movement.roman}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#181B23] hover:bg-[#242936] border border-[#2B303D] disabled:opacity-45 text-[#E8DFCE] transition-colors whitespace-nowrap shrink-0"
                  >
                    {isComposingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D9B672]" aria-hidden="true" />
                    ) : (
                      <Music className="w-3.5 h-3.5 text-[#D9B672]" aria-hidden="true" />
                    )}
                    <span>{renderedScore ? 'Re-compose' : 'Compose Lyria'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPlayMovement(movement.startTime)}
                    aria-label={`Listen to ${movement.roman}: ${movement.titleEn}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#181B23] hover:bg-[#B83B2A] text-[#F3EFE6] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#9A9488] mt-3 leading-relaxed">
                {movement.description}
              </p>

              <div className="mt-4 pt-3 border-t border-[#1B1E26] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8D877B]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{movement.modeName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{movement.leadInstruments.join(' / ')}</span>
                </div>
                <span className={renderedScore ? 'text-[#D9B672] font-medium' : 'text-[#7F796E]'}>
                  {renderedScore ? 'Lyria Pro Master' : 'Live Synth Preview'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
