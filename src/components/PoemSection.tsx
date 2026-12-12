import { FILM_ACTS, POEM_VERSES } from '../film/scriptData';
import { formatTimecode } from '../film/timeline';

interface PoemSectionProps {
  activeSubtitleId: string | null;
  onJumpToTime: (seconds: number) => void;
}

export function PoemSection({
  activeSubtitleId,
  onJumpToTime,
}: PoemSectionProps) {
  return (
    <section
      id="poem"
      aria-labelledby="poem-heading"
      className="pt-16 pb-14 border-t border-[#1A1D24]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left curatorial sticky column */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <p className="text-xs tracking-[0.18em] text-[#B8995C] mb-2">
            Tang Dynasty · c. 745 CE · Complete Text
          </p>
          <h2
            id="poem-heading"
            className="font-serif-sc text-2xl sm:text-3xl font-semibold text-[#F5F1E8] text-balance"
          >
            原诗全文与注疏 · Complete Poem
          </h2>
          <p className="font-editorial italic text-lg text-[#C9C1B2] mt-2">
            Li Bai (李白, 701–762)
          </p>
          <p className="text-sm text-[#9B9589] mt-4 leading-relaxed">
            Composed in Shandong as a parting song to friends before journeying south to Wu and
            Yue, following Li Bai’s departure from the imperial court in Chang’an. Every couplet
            below is synchronized to the film—click any line to jump directly to its scene.
          </p>

          <div className="mt-6 pt-5 border-t border-[#1D2028] text-xs text-[#8D877B] space-y-2">
            <div>Form · Yuefu Ballad (七言古风 / 乐府歌行)</div>
            <div>Length · 45 Lines · 327 Classical Characters</div>
            <div>Theme · Mythic Dreamscape & Unbowed Dignity</div>
          </div>
        </div>

        {/* Right synchronized verse column */}
        <div className="lg:col-span-8 space-y-10">
          {FILM_ACTS.map((act) => {
            const verses = POEM_VERSES.filter((v) => v.actIndex === act.index);
            return (
              <div key={act.roman}>
                <div className="flex items-baseline justify-between pb-2.5 mb-3 border-b border-[#1E2129]">
                  <h3 className="font-serif-sc text-base font-semibold text-[#D9B672]">
                    {act.roman} · {act.titleZh}
                  </h3>
                  <span className="font-timecode text-xs text-[#878175]">
                    {formatTimecode(act.startTime)} – {formatTimecode(act.endTime)}
                  </span>
                </div>

                <div className="divide-y divide-[#171A21]">
                  {verses.map((cue) => {
                    const isActive = activeSubtitleId === cue.id;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() => onJumpToTime(cue.startTime)}
                        className={`w-full text-left py-4 px-3 -mx-3 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#C8A25A] ${
                          isActive
                            ? 'bg-[#171512]'
                            : 'hover:bg-[#101218]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <p
                            className={`font-serif-sc text-lg sm:text-xl tracking-wide leading-relaxed ${
                              isActive ? 'text-[#FAF5E8] font-semibold' : 'text-[#EDE8DC]'
                            }`}
                          >
                            {cue.zh}
                          </p>
                          <span
                            className={`font-timecode text-xs shrink-0 ${
                              isActive ? 'text-[#D9B672]' : 'text-[#7C766B]'
                            }`}
                          >
                            {formatTimecode(cue.startTime)}
                          </span>
                        </div>
                        <p className="text-xs text-[#8E887C] mt-1">
                          {cue.pinyin}
                        </p>
                        <p className="font-editorial italic text-base sm:text-lg text-[#CFC8B9] mt-1.5 leading-snug">
                          {cue.en}
                        </p>
                        <p className="text-xs text-[#8B8579] mt-2 leading-relaxed max-w-2xl">
                          {cue.note}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
