import type { PlateKey } from './scriptData';

export interface ShotVideoPrompt {
  /** Whether this shot should chain directly from the exact final frame of the previous shot. */
  chainFromPrev: boolean;
  /** Transition style entering this shot from the previous shot. */
  transitionStyle: 'dissolve' | 'fade' | 'fadewhite';
  /** Transition duration in seconds for xfade / dual-video cross-dissolve. */
  transitionDuration: number;
  prompt: string;
  extensionPrompt: string;
}

export const PLATE_DISK_FILES: Record<PlateKey, string> = {
  act1: 'src/assets/images/act1_tianmu_shores_1797057366156.jpg',
  act2: 'src/assets/images/act2_mirror_lake_moon_1797057367483.jpg',
  act3: 'src/assets/images/act3_cloud_ladder_ascent_1797057367707.jpg',
  act4: 'src/assets/images/act4_thunder_stone_gate_1797057370572.jpg',
  act5: 'src/assets/images/act5_celestial_palace_1797057370762.jpg',
  act6: 'src/assets/images/act6_awakening_farewell_1797057371421.jpg',
};

const CINEMA_STYLE_HEADER =
  'Photorealistic 70mm IMAX CGI live-action film cinematography, hyper-realistic human anatomy, Tang Dynasty silk fabric physics, volumetric atmospheric lighting, consistent film color grading, natural anamorphic lens depth of field, smooth steady cinema camera movement, zero text, zero subtitles, zero watermarks.';

const CHAIN_HEADER =
  'SEAMLESS CONTINUOUS SHOT TRANSITION: The reference image is the EXACT final frame of the preceding shot—begin this clip directly from this frame with identical lighting, mist density, water, sky, Li Bai’s exact Tang silk robes and likeness, and smooth camera momentum so there is ZERO visual jump cut.';

export const SHOT_VIDEO_PROMPTS: Record<string, ShotVideoPrompt> = {
  // ===================== ACT I: MISTS OF THE EASTERN SEA =====================
  'shot-01': {
    chainFromPrev: false,
    transitionStyle: 'fade',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} Using the reference image, animate the lone Tang Dynasty poet Li Bai standing on the wet dark basalt sea cliff overlooking the vast East China Sea at blue hour. Ocean wind billows his dark indigo and ivory silk robes and stray strands of hair. Heavy sea mist rolls slowly across choppy waves below while distant towering jagged mountain peaks catch shifting warm amber cloudlight. Slow, majestic 70mm dolly-in camera movement.`,
    extensionPrompt:
      'Continue the scene seamlessly: the camera glides gently forward past Li Bai’s shoulder toward the misty sea horizon as denser clouds slowly part to reveal the golden-rimmed peaks of Mount Tianmu.',
  },
  'shot-02': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing smoothly from the sea-cliff horizon in the starting frame, the camera glides gracefully rightward and forward over the misty East China Sea toward the colossal jagged ridges of Mount Tianmu. Dramatic rosy-amber clouds continuously brighten, drift, and fade around the precipitous granite peaks while sea mist rises in volumetric twilight shafts.`,
    extensionPrompt:
      'Continue seamlessly: clouds swirl faster around the upper peaks, glowing warm amber-crimson and fading back to deep twilight slate as the camera pushes steadily closer over the dark rippling waves.',
  },
  'shot-03': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s telephoto approach toward Mount Tianmu, push heroically closer toward the towering central spire piercing the vault of heaven. Swirling silver-gold clouds cascade off the sheer wet granite cliffs as warm cloudbreak sunbeams illuminate the monumental scale of the summit.`,
    extensionPrompt:
      'Continue seamlessly: tilt upward gradually along the colossal storm-lit cliff face until the jagged summit towers into drifting high-altitude blue-gold clouds.',
  },
  'shot-04': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} From the starting frame’s misty sky and towering peaks, glide smoothly back toward the Tang Dynasty poet Li Bai standing on the coastal cliff in his dark indigo and ivory Tang silk robes with black hair ribbon. His wide silk sleeves billow in the ocean gale as twilight deepens into cool silver-blue dusk.`,
    extensionPrompt:
      'Continue seamlessly: Li Bai gently closes his eyes in reverie as luminous silver sea-mist rises and softly envelops the foreground in cool moonlit blue fog, creating a dreamy transition into night.',
  },

  // ===================== ACT II: MOONLIGHT OVER MIRROR LAKE =====================
  'shot-05': {
    chainFromPrev: false,
    transitionStyle: 'fade',
    transitionDuration: 2.0,
    prompt: `${CINEMA_STYLE_HEADER} Emerging smoothly out of drifting silver-blue midnight mist into the scene of the reference image: a gliding low-angle camera tracks serenely across the mirror-still dark waters of Mirror Lake beneath a luminous full moon. Li Bai in flowing pale ivory-and-indigo Tang silk robes stands calmly on the prow of a wooden skiff holding a warm glowing oil lantern as the boat cuts gently through shimmering lunar ripples.`,
    extensionPrompt:
      'Continue seamlessly: the wooden skiff glides forward across the glassy moonlit water toward the misty mountain silhouettes ahead, trailing delicate silver ripples and glowing lantern reflections.',
  },
  'shot-06': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s gliding wooden skiff on moonlit Mirror Lake, move smoothly closer into an intimate medium tracking shot beside Li Bai. His flowing silk robes and black headband ribbons drift gently in the midnight lake breeze; warm amber lantern light flickers softly across his weathered contemplative face while the bright full moon casts silver rim light along his silhouette and reflection.`,
    extensionPrompt:
      'Continue seamlessly: Li Bai gazes peacefully up at the full moon and dark shadowed peaks ahead as the skiff glides smoothly past low drifting mist toward the willow-lined bank.',
  },
  'shot-07': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing smoothly from the starting frame’s moonlit skiff approach, pan gently across the glassy dark water toward an ancient Tang Dynasty wooden pavilion nestled among weeping mossy willows on the misty shore. Warm amber lanterns glow inside the lakeside pavilion while silver mist curls silently over the water.`,
    extensionPrompt:
      'Continue seamlessly: the camera glides closer past swaying willow fronds dipping toward the dark mirrored water, reflecting golden pavilion light and silver moonlight.',
  },
  'shot-08': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing smoothly from the starting frame’s willow shore and dark reflective waters, glide low along the rippling emerald-black Shanxi river stream and tilt slowly upward toward the mist-shrouded jagged peaks beneath the starry deep blue night sky. Translucent silver mist ribbons drift across the silhouetted gorge walls.`,
    extensionPrompt:
      'Continue seamlessly: luminous pre-dawn mist swells gently upward from the emerald stream, softening the dark mountain silhouette as the very first warm pale glow of dawn begins to tint the high clouds.',
  },

  // ===================== ACT III: ASCENDING THE CLOUD LADDER =====================
  'shot-09': {
    chainFromPrev: false,
    transitionStyle: 'fade',
    transitionDuration: 2.0,
    prompt: `${CINEMA_STYLE_HEADER} Emerging smoothly out of swirling morning mountain mist into the reference image: a dynamic low-angle camera follows behind Li Bai climbing the steep ancient mossy stone steps carved into the sheer granite cliff of Mount Tianmu. His ivory and slate Tang silk robes billow in crisp high-altitude wind as his wooden mountain climbing clogs step steadily upward along the cliffside timber railing above a vast sunlit sea of clouds.`,
    extensionPrompt:
      'Continue seamlessly: Li Bai climbs higher past a gnarled ancient cliffside pine, pausing briefly to look out across the endless gilded sea of rolling clouds below.',
  },
  'shot-10': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s high cliffside stone stairs, execute a sweeping vertical crane ascent rising past Li Bai and the sheer granite precipice as the blazing crimson-gold sunrise bursts through the narrow mountain cleft. Volumetric golden god rays pierce swirling morning cloud vapor and bathe the ancient cliff pines in radiant amber light.`,
    extensionPrompt:
      'Continue seamlessly: the blazing morning sun climbs higher over the sea of clouds, flooding the sheer granite canyon walls with warm shimmering golden mist and crisp morning clarity.',
  },
  'shot-11': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s sunlit granite cliff and rolling cloud sea, glide smoothly into an expansive aerial panorama sweeping leftward across the labyrinthine jagged granite ridges and billowing white clouds of Mount Tianmu. Cloud waves roll like a slow ocean between sheer mossy spires as sunlight shifts across distant peaks.`,
    extensionPrompt:
      'Continue seamlessly: dense silver-white mist rises from the deep forested valleys below, winding around a thousand granite turns as the warm golden daylight gradually begins to cool.',
  },
  'shot-12': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing smoothly from the starting frame’s winding mountain ridges and drifting clouds, pull back contemplatively along the cliffside path as golden afternoon light cools rapidly into deep indigo twilight. Thick evening shadows and cool slate-blue mist roll swiftly across the mossy granite stones and pines as sudden dusk overtakes the mountain.`,
    extensionPrompt:
      'Continue seamlessly: twilight plunges into brooding storm-dark indigo night; brisk wind whips the mountain pine boughs as heavy dark rain clouds close over the canyon.',
  },

  // ===================== ACT IV: THE TEMPEST & STONE GATE =====================
  'shot-13': {
    chainFromPrev: false,
    transitionStyle: 'fade',
    transitionDuration: 1.8,
    prompt: `${CINEMA_STYLE_HEADER} Emerging smoothly from storm-dark indigo mountain fog into the reference image: dramatic cinema camera pushes low over foaming emerald-turquoise mountain rapids surging through a towering dark primordial gorge. Slanting rain and churning white mist sweep past wet black granite boulders and thrashing ancient cypress trees as storm clouds boil overhead.`,
    extensionPrompt:
      'Continue seamlessly: wind lashes the dark forest canopy and white spray erupts off the rushing rapids as the storm gorge deepens in brooding intensity.',
  },
  'shot-14': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s rain-lashed primordial gorge and foaming rapids, tilt steadily upward from the steaming dark river water toward churning indigo-black storm clouds heavy with rain. Pale vapor curls off the turbulent stream while faint electric-blue sheet lightning flickers deep inside the clouds above the colossal carved cliff face.`,
    extensionPrompt:
      'Continue seamlessly: rain intensifies into sweeping silver sheets across the wet black cliffs while eerie electric tension builds around the towering stone cliff wall ahead.',
  },
  'shot-15': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.2,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s storm-drenched gorge and towering cliff, a blinding jagged fork of white-blue lightning splits the pitch-black sky straight down the primordial canyon! Rain and churning mist ignite starkly in the flash, loose pebbles cascade down wet cliffs, and the camera feels a subtle concussive thunder tremor.`,
    extensionPrompt:
      'Continue seamlessly: aftershocks of lightning pulse across the storm clouds as a radiant hairline crack of warm golden light ignites down the exact center of the colossal ancient stone doors set in the cliff.',
  },
  'shot-16': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.2,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s glowing crack in the cliffside portal, push forward heroically straight toward the colossal ancient carved stone cavern doors. Amid swirling steam and falling stone dust, the massive doors grind wide open from the center, unleashing a blinding torrent of warm golden-amber celestial light and volumetric rays into the dark rain-drenched ravine.`,
    extensionPrompt:
      'Continue seamlessly: the camera glides irresistibly forward through the open stone gate straight into the dazzling, warm golden radiance until luminous golden light fills the entire frame.',
  },

  // ===================== ACT V: THE CELESTIAL PALACE =====================
  'shot-17': {
    chainFromPrev: false,
    transitionStyle: 'fadewhite',
    transitionDuration: 1.8,
    prompt: `${CINEMA_STYLE_HEADER} Emerging smoothly out of blazing warm golden celestial radiance into the reference image: a breathtaking 70mm IMAX aerial reveal glides over a boundless cerulean-azure cloud abyss toward a colossal mythic Tang Dynasty celestial palace of burnished gold and silver pavilions. Both a blazing golden sun and a luminous crescent moon shine simultaneously in the radiant sky above floating jade terraces.`,
    extensionPrompt:
      'Continue seamlessly: the camera sweeps grandly forward toward the gilded upturned Tang eaves and suspended jade bridges bathed in warm volumetric celestial sunbeams.',
  },
  'shot-18': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s sweeping approach to the golden celestial palace, arc majestically across the luminous floating terraces as ethereal Tang Dynasty deities draped in iridescent flowing rainbow-silk ribbons glide weightlessly on shimmering wind currents through golden cloud mist above the jade bridges.`,
    extensionPrompt:
      'Continue seamlessly: long translucent rainbow-silk ribbons trail gracefully through the golden air as more cloud immortals descend serenely toward the gleaming palace courtyards.',
  },
  'shot-19': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s celestial procession across the golden terraces, execute an ascending smooth orbital camera sweep circling the ornate jade walkways, glowing golden palace lanterns, and soaring celestial figures amid drifting radiant mist and golden dust motes under simultaneous sun and crescent moon.`,
    extensionPrompt:
      'Continue seamlessly: the entire celestial assembly gleams in transcendent golden-silver splendor as luminous cloud waves drift softly beneath the suspended jade bridges.',
  },
  'shot-20': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s radiant celestial palace at peak splendor, begin a slow, dreamlike pull-back as the golden light subtly trembles, dims, and cools into swirling silver-indigo dawn mist. The gilded pavilions and jade bridges soften and dissolve gently as dense cool fog drifts smoothly across the frame.`,
    extensionPrompt:
      'Continue seamlessly: tranquil pale blue-grey dawn mist completely envelops the fading silhouettes of the celestial palaces, leaving only soft drifting morning fog that bridges naturally into waking.',
  },

  // ===================== ACT VI: AWAKENING & THE UNBOWED FAREWELL =====================
  'shot-21': {
    chainFromPrev: false,
    transitionStyle: 'fade',
    transitionDuration: 2.2,
    prompt: `${CINEMA_STYLE_HEADER} Emerging gently out of tranquil pale morning mist into the reference image: a quiet, intimate 35mm chamber shot inside an authentic Tang Dynasty dark-wood mountain study at early misty dawn. Pan smoothly from the humble woven bamboo sleeping mat and white ceramic pillow across the wooden floor to the middle-aged poet Li Bai seated upright at his low dark-wood table beside a flickering warm oil lamp as cool blue mountain fog drifts outside the open lattice window.`,
    extensionPrompt:
      'Continue seamlessly: the warm oil-lamp flame flickers softly across Li Bai’s weathered contemplative face as he exhales a quiet sigh and gazes toward the misty green peaks outside.',
  },
  'shot-22': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s quiet dawn study chamber, glide smoothly into an intimate medium push-in on Li Bai seated in loose linen and indigo robes at his low dark-wood desk. He gently dips his calligraphy brush beside the celadon wine flagon, pausing to look out the tall carved wooden lattice window at the misty river winding through blue-grey mountains.`,
    extensionPrompt:
      'Continue seamlessly: soft morning air stirs the dark silk window curtain gently while warm candlelight and cool blue dawn illumination balance across his face and unrolled paper scroll.',
  },
  'shot-23': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.5,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s intimate portrait of Li Bai at his desk, hold in a resolute cinematic close-medium shot as he lifts his gaze toward the open dawn window with calm, unbowed dignity and quiet proud resolve. Warm golden oil-lamp light gleams in his eyes and beard as brighter silver morning light breaks over the distant misty mountain valley.`,
    extensionPrompt:
      'Continue seamlessly: Li Bai lowers his calligraphy brush gracefully onto the parchment scroll with steady poise, then looks peacefully back toward the open misty peaks in timeless liberty.',
  },
  'shot-24': {
    chainFromPrev: true,
    transitionStyle: 'dissolve',
    transitionDuration: 1.8,
    prompt: `${CINEMA_STYLE_HEADER} ${CHAIN_HEADER} Continuing seamlessly from the starting frame’s candlelit desk and open lattice window, drift slowly and serenely past the quiet study table toward the open wooden lattice window, gazing out over the vast misty Tang mountain peaks and winding river bathed in soft tranquil morning light as pale fog glides peacefully through the valley.`,
    extensionPrompt:
      'Continue seamlessly: hold in tranquil contemplative stillness as soft silver mountain mist drifts slowly across the green peaks and glowing dawn horizon.',
  },
};

export const ACT_SCORE_PROMPTS: Record<number, string> = {
  0: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing, NO modern electronic beats. Slow majestic D Gong pentatonic overture evoking a misty East China Sea horizon and towering mythical Mount Tianmu. Features deep resonant bronze Bianzhong bells, solitary expressive bamboo Xiao flute with airy breath, plucked Guqin silk string harmonics, and a lush wide cinematic Chinese string orchestra in a grand concert hall. 58 BPM, atmospheric, awe-inspiring, photorealistic film soundtrack quality.',
  1: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing. Serene nocturnal B Yu pentatonic film cue depicting a moonlit wooden skiff gliding over glass-still Mirror Lake at midnight. Features shimmering liquid Guzheng arpeggios, haunting expressive bowed Erhu melody, gentle breathy bamboo Xiao flute, and soft sustained Chinese chamber strings with deep hall reverb. 64 BPM, poetic, dreamlike, luminous.',
  2: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing. Inspiring ascending A Zhi pentatonic film cue depicting climbing sheer granite mountain cliffs into a golden sunrise above a sea of clouds. Features crisp rhythmic Pipa plucks, soaring bright bamboo Dizi flute, sweeping Guzheng glissandi, and triumphant swelling Chinese orchestral strings. 78 BPM, uplifting, heroic, majestic sunrise atmosphere.',
  3: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing. Dramatic, intense E Shang-BianZhi storm climax depicting roaring mountain rapids, blinding lightning, and a colossal stone cavern gate thundering open. Features booming Tang ceremonial war drums, rapid virtuoso Pipa tremolos, urgent soaring Erhu and low orchestral strings, dramatic bronze gong swells and deep cinematic tension. 104 BPM, epic, thunderous, suspenseful.',
  4: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing. Transcendent, radiant G Gong Tang Dynasty courtly Yayue orchestral masterpiece depicting a golden celestial palace suspended in azure clouds with flying immortals. Features crystalline bronze Bianzhong chime cascades, shimmering Guzheng sweeps, graceful Dizi and Sheng harmonies, and glorious full Chinese symphonic strings. 74 BPM, awe-inspiring, heavenly, opulent.',
  5: 'Purely instrumental cinematic traditional Chinese orchestral film score, NO vocals, NO singing. Intimate, deeply moving D Yu-Gong rubato epilogue depicting awakening at misty dawn in a candlelit wooden study and Li Bai’s unbowed farewell. Opens with solitary contemplative Guqin and tender weeping Erhu, gently joined by warm bamboo Xiao, swelling once into a proud, noble full orchestral cadence before resolving peacefully into mountain stillness. 56 BPM, dignified, bittersweet, unforgettable.',
};

export const NARRATION_STYLE_BY_ACT: Record<number, string> = {
  0: 'Deep, resonant, unhurried male classical Chinese poetry narrator reciting Tang Dynasty verse with quiet awe and vast maritime grandeur. Natural pauses at punctuation, measured cinematic pacing.',
  1: 'Gentle, lyrical, hushed male classical Chinese poetry narrator reciting moonlit Tang verse with dreamy intimacy and flowing rhythm over quiet midnight waters.',
  2: 'Clear, elevated, vigorous male classical Chinese poetry narrator reciting Tang mountain-climbing verse with rising excitement and wonder at sunrise.',
  3: 'Dramatic, powerful, intense male classical Chinese poetry narrator reciting stormy Tang verse with thunderous gravitas, sharp articulation, and breathless suspense.',
  4: 'Majestic, radiant, soaring male classical Chinese poetry narrator reciting mythic Tang celestial verse with ecstatic wonder and ceremonial cadence.',
  5: 'Reflective, weathered, deeply dignified male classical Chinese poetry narrator reciting Li Bai’s awakening and farewell—beginning with a quiet sigh and rising into proud, unbowed defiance on the final lines.',
};
