export type PlateKey =
  | 'act1'
  | 'act2'
  | 'act3'
  | 'act4'
  | 'act5'
  | 'act6';

export type VfxPreset =
  | 'sea_mist'
  | 'moon_ripples'
  | 'dawn_clouds'
  | 'storm_thunder'
  | 'celestial_gold'
  | 'dawn_embers'
  | 'credits';

export type TransitionType = 'fade_black' | 'cross_dissolve' | 'flash_cut';

export interface CameraKeyframe {
  scale: number;
  /** Horizontal focal offset in normalized [-0.5, 0.5] plate coordinates (0 = centered). */
  panX: number;
  /** Vertical focal offset in normalized [-0.5, 0.5] plate coordinates (0 = centered). */
  panY: number;
  rotateDeg: number;
}

export interface LightingGrade {
  brightness: number;
  contrast: number;
  saturate: number;
  tintColor: string;
  tintAlpha: number;
  vignetteStrength: number;
}

export interface SubtitleCue {
  id: string;
  actIndex: number;
  shotId: string;
  startTime: number;
  endTime: number;
  zh: string;
  pinyin: string;
  en: string;
  note: string;
}

export interface FilmShot {
  id: string;
  shotNumber: number;
  actIndex: number;
  startTime: number;
  endTime: number;
  titleZh: string;
  titleEn: string;
  cameraDirection: string;
  plateKey: PlateKey;
  cameraStart: CameraKeyframe;
  cameraEnd: CameraKeyframe;
  lighting: LightingGrade;
  vfxPreset: VfxPreset;
  transitionIn: TransitionType;
  /** Optional timestamp (seconds) where a lightning/thunder shockwave triggers. */
  thunderPeakTime?: number;
  subtitleCues: SubtitleCue[];
}

export interface FilmAct {
  index: number;
  roman: string;
  titleZh: string;
  titleEn: string;
  startTime: number;
  endTime: number;
  plateKey: PlateKey;
  imagePath: string;
  imageAlt: string;
  cinematographyNote: string;
  lightingStyle: string;
  musicalModeZh: string;
  musicalModeEn: string;
}

export interface ScoreMovement {
  actIndex: number;
  roman: string;
  titleZh: string;
  titleEn: string;
  startTime: number;
  endTime: number;
  modeName: string;
  keyRootHz: number;
  /** Semitone intervals relative to keyRootHz forming authentic Chinese pentatonic / heptatonic modal color. */
  scaleSemitones: number[];
  bpm: number;
  leadInstruments: string[];
  /** Relative weights (0..1) for the 6 orchestral voices: guqin, xiao, erhu, pipa, bianzhong, drum */
  voiceMix: {
    guqin: number;
    xiao: number;
    erhu: number;
    pipa: number;
    bianzhong: number;
    drum: number;
  };
  description: string;
}

export const FILM_DURATION_SECONDS = 615; // 10:15 exact non-looping feature runtime
export const CREDITS_START_SECONDS = 595; // 09:55 -> 10:15 rolling epilogue credits

export const PLATE_ASSETS: Record<PlateKey, string> = {
  act1: '/src/assets/images/act1_tianmu_shores_1797057366156.jpg',
  act2: '/src/assets/images/act2_mirror_lake_moon_1797057367483.jpg',
  act3: '/src/assets/images/act3_cloud_ladder_ascent_1797057367707.jpg',
  act4: '/src/assets/images/act4_thunder_stone_gate_1797057370572.jpg',
  act5: '/src/assets/images/act5_celestial_palace_1797057370762.jpg',
  act6: '/src/assets/images/act6_awakening_farewell_1797057371421.jpg',
};

export const FILM_ACTS: FilmAct[] = [
  {
    index: 0,
    roman: 'Act I',
    titleZh: '烟涛微茫 · 遥望天姥',
    titleEn: 'Mists of the Eastern Sea',
    startTime: 0,
    endTime: 100,
    plateKey: 'act1',
    imagePath: PLATE_ASSETS.act1,
    imageAlt:
      'Photorealistic CGI scene of Li Bai in dark indigo silk robes standing on a coastal cliff overlooking the misty East China Sea toward Mount Tianmu',
    cinematographyNote:
      '70mm anamorphic establishing horizon. Slow push-in past wet basalt sea-cliffs toward distant jagged peaks lit by amber breaks in blue-hour storm clouds.',
    lightingStyle: 'Blue-hour coastal haze · warm cloudbreak rim light',
    musicalModeZh: '宫调 · 沧海序曲',
    musicalModeEn: 'Gong Mode · Sea Overture',
  },
  {
    index: 1,
    roman: 'Act II',
    titleZh: '湖月照影 · 夜度剡溪',
    titleEn: 'Moonlight Over Mirror Lake',
    startTime: 100,
    endTime: 200,
    plateKey: 'act2',
    imagePath: PLATE_ASSETS.act2,
    imageAlt:
      'Photorealistic CGI scene of Li Bai gliding across moonlit Mirror Lake in a wooden skiff surrounded by silver mist and willow shores',
    cinematographyNote:
      'Gliding low-angle tracking shot hovering inches above dark reflective ink water, tracing the silver moonlight reflection from Mirror Lake into the Shanxi gorge.',
    lightingStyle: 'Silver lunar speculars · warm skiff lantern key',
    musicalModeZh: '羽调 · 镜湖夜航',
    musicalModeEn: 'Yu Mode · Nocturne on Mirror Lake',
  },
  {
    index: 2,
    roman: 'Act III',
    titleZh: '青云梯上 · 半壁海日',
    titleEn: 'Ascending the Cloud Ladder',
    startTime: 200,
    endTime: 300,
    plateKey: 'act3',
    imagePath: PLATE_ASSETS.act3,
    imageAlt:
      'Photorealistic CGI scene of Li Bai climbing ancient mossy stone steps carved into sheer granite cliffs of Mount Tianmu above a golden sunlit sea of clouds',
    cinematographyNote:
      'Vertiginous vertical crane ascent along moss-covered cliffside stairs, revealing the crimson eastern sunrise blazing through a sheer rock cleft above a rolling sea of clouds.',
    lightingStyle: 'Volumetric sunrise god rays · gilded cloud sea',
    musicalModeZh: '徵调 · 登梯破晓',
    musicalModeEn: 'Zhi Mode · Ascent at Dawn',
  },
  {
    index: 3,
    roman: 'Act IV',
    titleZh: '洞天惊雷 · 石扉中开',
    titleEn: 'The Tempest & Stone Gate',
    startTime: 300,
    endTime: 400,
    plateKey: 'act4',
    imagePath: PLATE_ASSETS.act4,
    imageAlt:
      'Photorealistic CGI scene of a stormy primordial mountain gorge split by white lightning as a colossal carved stone cavern gate opens with golden light',
    cinematographyNote:
      'Chiaroscuro storm cinematography. Rain-swept telephoto push across foaming emerald rapids culminating in a camera-shaking thunderbolt flash as the ancient stone portal cracks open.',
    lightingStyle: 'Storm indigo chiaroscuro · white lightning & golden portal spill',
    musicalModeZh: '商变徵 · 霹雳崩摧',
    musicalModeEn: 'Shang / Bian-Zhi · Thunderbolt Rift',
  },
  {
    index: 4,
    roman: 'Act V',
    titleZh: '青冥仙宫 · 霓衣风马',
    titleEn: 'The Celestial Palace',
    startTime: 400,
    endTime: 500,
    plateKey: 'act5',
    imagePath: PLATE_ASSETS.act5,
    imageAlt:
      'Photorealistic CGI scene of golden and silver Tang Dynasty celestial pavilions suspended over an azure cloud abyss under simultaneous sun and crescent moon',
    cinematographyNote:
      'Expansive aerial vista sweeping across suspended jade bridges and gilded Tang eaves where sun and crescent moon burn simultaneously over a bottomless cerulean cloud void.',
    lightingStyle: 'Dual solar-lunar illumination · radiant amber aureole',
    musicalModeZh: '角宫合奏 · 仙乐霓裳',
    musicalModeEn: 'Jue-Gong Ensemble · Celestial Procession',
  },
  {
    index: 5,
    roman: 'Act VI',
    titleZh: '觉后长嗟 · 留别东鲁',
    titleEn: 'Awakening & The Unbowed Farewell',
    startTime: 500,
    endTime: 615,
    plateKey: 'act6',
    imagePath: PLATE_ASSETS.act6,
    imageAlt:
      'Photorealistic CGI portrait of Li Bai seated at dawn in a candlelit Tang wooden mountain study beside his bamboo mat and ceramic pillow overlooking misty peaks',
    cinematographyNote:
      'Intimate 35mm chamber portrait. Warm flickering oil-lamp glow on the poet’s weathered face gives way to cool misty blue mountain dawn as he sets brush to paper in quiet defiance.',
    lightingStyle: 'Warm oil-lamp key · cool misty dawn window fill',
    musicalModeZh: '羽宫散板 · 青崖白鹿',
    musicalModeEn: 'Yu-Gong Rubato · White Deer & Farewell',
  },
];

export const FILM_SHOTS: FilmShot[] = [
  // ===================== ACT I (0 - 100s) =====================
  {
    id: 'shot-01',
    shotNumber: 1,
    actIndex: 0,
    startTime: 0,
    endTime: 25,
    titleZh: '序幕 · 东海烟涛',
    titleEn: 'Prologue: Mists of the Eastern Sea',
    cameraDirection: 'Wide Establishing Dolly-In · 70mm Anamorphic',
    plateKey: 'act1',
    cameraStart: { scale: 1.06, panX: -0.02, panY: 0.01, rotateDeg: 0 },
    cameraEnd: { scale: 1.15, panX: 0.02, panY: -0.01, rotateDeg: 0.3 },
    lighting: {
      brightness: 0.94,
      contrast: 1.06,
      saturate: 0.95,
      tintColor: '#122238',
      tintAlpha: 0.14,
      vignetteStrength: 0.48,
    },
    vfxPreset: 'sea_mist',
    transitionIn: 'fade_black',
    subtitleCues: [
      {
        id: 'cue-01',
        actIndex: 0,
        shotId: 'shot-01',
        startTime: 4,
        endTime: 22,
        zh: '海客谈瀛洲，烟涛微茫信难求；',
        pinyin: 'Hǎi kè tán Yíngzhōu, yān tāo wēi máng xìn nán qiú;',
        en: 'Seafarers speak of fabled Yingzhou, lost in dim mists and waves beyond all reach;',
        note: 'Yingzhou (瀛洲) is one of the three mythical immortal islands of the Eastern Sea in classical Chinese cosmology.',
      },
    ],
  },
  {
    id: 'shot-02',
    shotNumber: 2,
    actIndex: 0,
    startTime: 25,
    endTime: 50,
    titleZh: '越人遥指 · 云霞明灭',
    titleEn: 'Rumors of Mount Tianmu',
    cameraDirection: 'Slow Pan Right Toward Distant Peaks · 50mm',
    plateKey: 'act1',
    cameraStart: { scale: 1.18, panX: -0.06, panY: -0.02, rotateDeg: 0.2 },
    cameraEnd: { scale: 1.26, panX: 0.08, panY: -0.04, rotateDeg: -0.2 },
    lighting: {
      brightness: 1.0,
      contrast: 1.08,
      saturate: 1.04,
      tintColor: '#2A1D12',
      tintAlpha: 0.1,
      vignetteStrength: 0.42,
    },
    vfxPreset: 'sea_mist',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-02',
        actIndex: 0,
        shotId: 'shot-02',
        startTime: 28,
        endTime: 46,
        zh: '越人语天姥，云霞明灭或可睹。',
        pinyin: 'Yuè rén yǔ Tiānmǔ, yún xiá míng miè huò kě dǔ.',
        en: 'Yet folk of Yue tell of Mount Tianmu, glimpsed where glowing clouds brighten and fade.',
        note: 'Mount Tianmu (天姥山) rises in Xinchang County, Zhejiang—ancient land of Yue (越), revered by Six Dynasties landscape poets.',
      },
    ],
  },
  {
    id: 'shot-03',
    shotNumber: 3,
    actIndex: 0,
    startTime: 50,
    endTime: 75,
    titleZh: '连天横绝 · 势拔五岳',
    titleEn: 'Towering Above the Five Sacred Peaks',
    cameraDirection: 'Heroic Push-In on Tianmu Summit · Telephoto',
    plateKey: 'act1',
    cameraStart: { scale: 1.28, panX: 0.12, panY: -0.06, rotateDeg: 0 },
    cameraEnd: { scale: 1.44, panX: 0.16, panY: -0.1, rotateDeg: 0.4 },
    lighting: {
      brightness: 1.05,
      contrast: 1.12,
      saturate: 1.12,
      tintColor: '#4A2B14',
      tintAlpha: 0.12,
      vignetteStrength: 0.45,
    },
    vfxPreset: 'sea_mist',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-03',
        actIndex: 0,
        shotId: 'shot-03',
        startTime: 53,
        endTime: 71,
        zh: '天姥连天向天横，势拔五岳掩赤城。',
        pinyin: 'Tiānmǔ lián tiān xiàng tiān héng, shì bá Wǔyuè yǎn Chìchéng.',
        en: 'Tianmu stretches across the very vault of heaven, outsoaring the Five Sacred Peaks and overshadowing Scarlet Wall.',
        note: 'Chicheng (赤城, Scarlet Wall) is the dramatic red-cliffed gateway mountain of Tiantai; the Five Sacred Peaks (五岳) are China’s paramount mountains.',
      },
    ],
  },
  {
    id: 'shot-04',
    shotNumber: 4,
    actIndex: 0,
    startTime: 75,
    endTime: 100,
    titleZh: '天台俯首 · 东南欲倾',
    titleEn: 'Tiantai Bows to the Southeast',
    cameraDirection: 'Over-the-Shoulder Silhouette Pullback · 40mm',
    plateKey: 'act1',
    cameraStart: { scale: 1.32, panX: -0.15, panY: 0.04, rotateDeg: -0.3 },
    cameraEnd: { scale: 1.1, panX: -0.04, panY: 0.01, rotateDeg: 0 },
    lighting: {
      brightness: 0.92,
      contrast: 1.1,
      saturate: 0.92,
      tintColor: '#0E1928',
      tintAlpha: 0.2,
      vignetteStrength: 0.55,
    },
    vfxPreset: 'sea_mist',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-04',
        actIndex: 0,
        shotId: 'shot-04',
        startTime: 78,
        endTime: 96,
        zh: '天台四万八千丈，对此欲倒东南倾。',
        pinyin: 'Tiāntái sì wàn bā qiān zhàng, duì cǐ yù dǎo dōngnán qīng.',
        en: 'Even Mount Tiantai, forty-eight thousand fathoms high, seems to bow and lean southeast before its majesty.',
        note: 'Classic Li Bai hyperbole: measuring mountain grandeur not by dry geography, but by mythic awe and spiritual altitude.',
      },
    ],
  },

  // ===================== ACT II (100 - 200s) =====================
  {
    id: 'shot-05',
    shotNumber: 5,
    actIndex: 1,
    startTime: 100,
    endTime: 125,
    titleZh: '梦入吴越 · 飞度镜湖',
    titleEn: 'Flight Across Moonlit Mirror Lake',
    cameraDirection: 'Gliding Wide Boat Track · Anamorphic',
    plateKey: 'act2',
    cameraStart: { scale: 1.06, panX: -0.04, panY: -0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.16, panX: 0.04, panY: 0.0, rotateDeg: 0.25 },
    lighting: {
      brightness: 0.96,
      contrast: 1.06,
      saturate: 0.98,
      tintColor: '#0D1E36',
      tintAlpha: 0.14,
      vignetteStrength: 0.46,
    },
    vfxPreset: 'moon_ripples',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-05',
        actIndex: 1,
        shotId: 'shot-05',
        startTime: 104,
        endTime: 121,
        zh: '我欲因之梦吴越，一夜飞度镜湖月。',
        pinyin: 'Wǒ yù yīn zhī mèng Wú-Yuè, yī yè fēi dù Jìnghú yuè.',
        en: 'Moved by these tales, I dreamed of Wu and Yue, flying in a single night across Mirror Lake beneath the moon.',
        note: 'Mirror Lake (镜湖, also Jianhu) lies south of Shaoxing, famed for glass-clear reflections that inspired Tang poets.',
      },
    ],
  },
  {
    id: 'shot-06',
    shotNumber: 6,
    actIndex: 1,
    startTime: 125,
    endTime: 150,
    titleZh: '孤影临波 · 月照白衣',
    titleEn: 'Moonlight Tracing the Poet’s Shadow',
    cameraDirection: 'Medium Portrait Push on Skiff & Lantern · 65mm',
    plateKey: 'act2',
    cameraStart: { scale: 1.24, panX: -0.1, panY: 0.03, rotateDeg: 0 },
    cameraEnd: { scale: 1.38, panX: -0.07, panY: -0.01, rotateDeg: -0.25 },
    lighting: {
      brightness: 1.03,
      contrast: 1.08,
      saturate: 1.05,
      tintColor: '#1B2D47',
      tintAlpha: 0.08,
      vignetteStrength: 0.5,
    },
    vfxPreset: 'moon_ripples',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-06',
        actIndex: 1,
        shotId: 'shot-06',
        startTime: 128,
        endTime: 146,
        zh: '湖月照我影，送我至剡溪。',
        pinyin: 'Hú yuè zhào wǒ yǐng, sòng wǒ zhì Shànxī.',
        en: 'The lake moon illuminated my drifting shadow, escorting me all the way to the Shanxi stream.',
        note: 'Shanxi (剡溪) winds southward from Shaoxing directly toward the foothills of Mount Tianmu.',
      },
    ],
  },
  {
    id: 'shot-07',
    shotNumber: 7,
    actIndex: 1,
    startTime: 150,
    endTime: 175,
    titleZh: '谢公宿处 · 柳岸孤亭',
    titleEn: 'The Lodging of Lord Xie Lingyun',
    cameraDirection: 'Slow Pan Right Across Moonlit Pavilion · 50mm',
    plateKey: 'act2',
    cameraStart: { scale: 1.22, panX: 0.04, panY: -0.04, rotateDeg: 0.2 },
    cameraEnd: { scale: 1.34, panX: 0.16, panY: 0.02, rotateDeg: -0.15 },
    lighting: {
      brightness: 1.0,
      contrast: 1.1,
      saturate: 1.02,
      tintColor: '#112238',
      tintAlpha: 0.12,
      vignetteStrength: 0.44,
    },
    vfxPreset: 'moon_ripples',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-07',
        actIndex: 1,
        shotId: 'shot-07',
        startTime: 153,
        endTime: 171,
        zh: '谢公宿处今尚在，',
        pinyin: 'Xiè gōng sù chù jīn shàng zài,',
        en: 'Where the great poet Xie Lingyun once lodged still stands today,',
        note: 'Xie Lingyun (谢灵运, 385–433), founder of Chinese mountain-and-water (山水) poetry, whom Li Bai deeply admired.',
      },
    ],
  },
  {
    id: 'shot-08',
    shotNumber: 8,
    actIndex: 1,
    startTime: 175,
    endTime: 200,
    titleZh: '渌水荡漾 · 清猿夜啼',
    titleEn: 'Rippling Emerald Waters & Gibbon Cries',
    cameraDirection: 'Low Water-Line Tilt Up to Lunar Reflection · 35mm',
    plateKey: 'act2',
    cameraStart: { scale: 1.18, panX: 0.1, panY: 0.1, rotateDeg: 0 },
    cameraEnd: { scale: 1.08, panX: 0.0, panY: -0.05, rotateDeg: 0 },
    lighting: {
      brightness: 0.94,
      contrast: 1.08,
      saturate: 0.96,
      tintColor: '#0A1A2B',
      tintAlpha: 0.18,
      vignetteStrength: 0.54,
    },
    vfxPreset: 'moon_ripples',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-08',
        actIndex: 1,
        shotId: 'shot-08',
        startTime: 178,
        endTime: 196,
        zh: '渌水荡漾清猿啼。',
        pinyin: 'lù shuǐ dàng yàng qīng yuán tí.',
        en: 'Where clear emerald waters ripple softly and mountain gibbons cry through the night.',
        note: 'The haunting call of wild gibbons over clear mountain waters evokes both solitude and the crossing into an enchanted realm.',
      },
    ],
  },

  // ===================== ACT III (200 - 300s) =====================
  {
    id: 'shot-09',
    shotNumber: 9,
    actIndex: 2,
    startTime: 200,
    endTime: 225,
    titleZh: '谢公木屐 · 步登石阶',
    titleEn: 'Climbing Clogs on the Cloud Ladder',
    cameraDirection: 'Low Heroic Tracking Behind Poet · 35mm',
    plateKey: 'act3',
    cameraStart: { scale: 1.24, panX: 0.14, panY: 0.1, rotateDeg: -0.3 },
    cameraEnd: { scale: 1.34, panX: 0.1, panY: 0.0, rotateDeg: 0.2 },
    lighting: {
      brightness: 1.02,
      contrast: 1.06,
      saturate: 1.06,
      tintColor: '#3B250C',
      tintAlpha: 0.08,
      vignetteStrength: 0.38,
    },
    vfxPreset: 'dawn_clouds',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-09',
        actIndex: 2,
        shotId: 'shot-09',
        startTime: 204,
        endTime: 221,
        zh: '脚著谢公屐，身登青云梯。',
        pinyin: 'Jiǎo zhuó Xiè gōng jī, shēn dēng qīng yún tī.',
        en: 'Lacing on Lord Xie’s wooden climbing clogs, I ascend the sheer ladder into the azure clouds.',
        note: 'Xie Lingyun invented detachable-cleat wooden clogs (谢公屐): removing the front teeth when climbing uphill and the rear teeth when descending.',
      },
    ],
  },
  {
    id: 'shot-10',
    shotNumber: 10,
    actIndex: 2,
    startTime: 225,
    endTime: 250,
    titleZh: '半壁海日 · 破云金光',
    titleEn: 'Halfway Up the Cliff: The Sea-Born Sun',
    cameraDirection: 'Slow Crane Rise Toward Sunlit Rock Cleft · 50mm',
    plateKey: 'act3',
    cameraStart: { scale: 1.22, panX: 0.04, panY: 0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.38, panX: 0.06, panY: -0.07, rotateDeg: 0.35 },
    lighting: {
      brightness: 1.08,
      contrast: 1.08,
      saturate: 1.15,
      tintColor: '#6E3E11',
      tintAlpha: 0.12,
      vignetteStrength: 0.34,
    },
    vfxPreset: 'dawn_clouds',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-10',
        actIndex: 2,
        shotId: 'shot-10',
        startTime: 228,
        endTime: 246,
        zh: '半壁见海日，空中闻天鸡。',
        pinyin: 'Bàn bì jiàn hǎi rì, kōng zhōng wén tiān jī.',
        en: 'Halfway up the sheer cliff I behold the sun rising over the sea, and hear the Heavenly Rooster crowing in midair.',
        note: 'In mythic lore, the Heavenly Rooster (天鸡) perches atop a giant peach tree on Mount Dushuo; when dawn strikes, it crows first and all roosters on earth answer.',
      },
    ],
  },
  {
    id: 'shot-11',
    shotNumber: 11,
    actIndex: 2,
    startTime: 250,
    endTime: 275,
    titleZh: '千岩万转 · 云海茫茫',
    titleEn: 'A Thousand Winding Crags',
    cameraDirection: 'Sweeping Panorama Left Over Cloud Sea · 28mm',
    plateKey: 'act3',
    cameraStart: { scale: 1.12, panX: 0.08, panY: -0.02, rotateDeg: 0.2 },
    cameraEnd: { scale: 1.2, panX: -0.14, panY: 0.04, rotateDeg: -0.25 },
    lighting: {
      brightness: 0.98,
      contrast: 1.08,
      saturate: 1.02,
      tintColor: '#2B3A4E',
      tintAlpha: 0.1,
      vignetteStrength: 0.42,
    },
    vfxPreset: 'dawn_clouds',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-11',
        actIndex: 2,
        shotId: 'shot-11',
        startTime: 253,
        endTime: 271,
        zh: '千岩万转路不定，',
        pinyin: 'Qiān yán wàn zhuǎn lù bù dìng,',
        en: 'Through a thousand crags and ten thousand turns the mountain path winds without certainty,',
        note: 'Time itself dilates inside the dream: morning dawn melts seamlessly into winding labyrinthine slopes.',
      },
    ],
  },
  {
    id: 'shot-12',
    shotNumber: 12,
    actIndex: 2,
    startTime: 275,
    endTime: 300,
    titleZh: '迷花倚石 · 暮色忽暝',
    titleEn: 'Enthralled by Blossoms as Dusk Falls',
    cameraDirection: 'Slow Pull-Back with Dusk Color Shift · 40mm',
    plateKey: 'act3',
    cameraStart: { scale: 1.18, panX: -0.04, panY: 0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.06, panX: 0.02, panY: -0.02, rotateDeg: 0 },
    lighting: {
      brightness: 0.78,
      contrast: 1.14,
      saturate: 0.82,
      tintColor: '#131D30',
      tintAlpha: 0.32,
      vignetteStrength: 0.6,
    },
    vfxPreset: 'dawn_clouds',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-12',
        actIndex: 2,
        shotId: 'shot-12',
        startTime: 278,
        endTime: 296,
        zh: '迷花倚石忽已暝。',
        pinyin: 'mí huā yǐ shí hū yǐ míng.',
        en: 'Entranced by wild blossoms, leaning against mossy stone, suddenly twilight descends.',
        note: 'The abrupt fall of dusk marks the dramatic pivot from serene mountain pilgrimage to elemental supernatural awe.',
      },
    ],
  },

  // ===================== ACT IV (300 - 400s) =====================
  {
    id: 'shot-13',
    shotNumber: 13,
    actIndex: 3,
    startTime: 300,
    endTime: 325,
    titleZh: '熊咆龙吟 · 深林震栗',
    titleEn: 'Bears Roar & Dragons Chant',
    cameraDirection: 'Low-Angle Push Over Foaming Rapids · 35mm',
    plateKey: 'act4',
    cameraStart: { scale: 1.1, panX: -0.06, panY: 0.08, rotateDeg: -0.3 },
    cameraEnd: { scale: 1.24, panX: -0.02, panY: 0.0, rotateDeg: 0.3 },
    lighting: {
      brightness: 0.86,
      contrast: 1.16,
      saturate: 0.94,
      tintColor: '#0A1726',
      tintAlpha: 0.24,
      vignetteStrength: 0.56,
    },
    vfxPreset: 'storm_thunder',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-13',
        actIndex: 3,
        shotId: 'shot-13',
        startTime: 304,
        endTime: 321,
        zh: '熊咆龙吟殷岩泉，栗深林兮惊层巅。',
        pinyin: 'Xióng páo lóng yín yǐn yán quán, lì shēn lín xī jīng céng diān.',
        en: 'Bears roar and dragons chant, shaking the rocky cascades, making the deep forest shudder and the tiered peaks tremble.',
        note: 'The archaic particle 兮 (xī) recalls the shamanic 楚辞 (Songs of Chu), heightening mythic dread and grandeur.',
      },
    ],
  },
  {
    id: 'shot-14',
    shotNumber: 14,
    actIndex: 3,
    startTime: 325,
    endTime: 350,
    titleZh: '青云欲雨 · 澹水生烟',
    titleEn: 'Ink-Dark Clouds Heavy With Rain',
    cameraDirection: 'Tilt Up Into Storm Sky & Ravine Mist · 40mm',
    plateKey: 'act4',
    cameraStart: { scale: 1.2, panX: -0.05, panY: 0.05, rotateDeg: 0 },
    cameraEnd: { scale: 1.32, panX: -0.08, panY: -0.1, rotateDeg: -0.4 },
    lighting: {
      brightness: 0.82,
      contrast: 1.18,
      saturate: 0.9,
      tintColor: '#0D1E30',
      tintAlpha: 0.28,
      vignetteStrength: 0.58,
    },
    vfxPreset: 'storm_thunder',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-14',
        actIndex: 3,
        shotId: 'shot-14',
        startTime: 328,
        endTime: 346,
        zh: '云青青兮欲雨，水澹澹兮生烟。',
        pinyin: 'Yún qīngqīng xī yù yǔ, shuǐ dàndàn xī shēng yān.',
        en: 'Dark indigo clouds gather heavy with rain; restless waters breathe pale mist into the gorge.',
        note: 'Visual stillness right before the cataclysm—the coiled tension preceding the lightning cleave.',
      },
    ],
  },
  {
    id: 'shot-15',
    shotNumber: 15,
    actIndex: 3,
    startTime: 350,
    endTime: 375,
    titleZh: '列缺霹雳 · 丘峦崩摧',
    titleEn: 'Lightning Splits the Mountain Crags',
    cameraDirection: 'Impact Push with Shockwave Tremor · 28mm',
    plateKey: 'act4',
    cameraStart: { scale: 1.12, panX: -0.06, panY: -0.08, rotateDeg: 0.4 },
    cameraEnd: { scale: 1.28, panX: 0.04, panY: -0.02, rotateDeg: -0.5 },
    lighting: {
      brightness: 1.1,
      contrast: 1.22,
      saturate: 1.08,
      tintColor: '#1E3A5F',
      tintAlpha: 0.14,
      vignetteStrength: 0.5,
    },
    vfxPreset: 'storm_thunder',
    transitionIn: 'cross_dissolve',
    thunderPeakTime: 353.5,
    subtitleCues: [
      {
        id: 'cue-15',
        actIndex: 3,
        shotId: 'shot-15',
        startTime: 353,
        endTime: 371,
        zh: '列缺霹雳，丘峦崩摧。',
        pinyin: 'Lièquē pīlì, qiūluán bēngcuī.',
        en: 'Blinding lightning cleaves the sky and thunder crashes—hills and crags shatter asunder!',
        note: 'Lièquē (列缺) is the ancient poetic name for the goddess/bolt of lightning tearing open the clouds.',
      },
    ],
  },
  {
    id: 'shot-16',
    shotNumber: 16,
    actIndex: 3,
    startTime: 375,
    endTime: 400,
    titleZh: '洞天石扉 · 訇然中开',
    titleEn: 'The Cavern Stone Gate Thunders Open',
    cameraDirection: 'Dramatic Push Straight Into Golden Portal · 50mm',
    plateKey: 'act4',
    cameraStart: { scale: 1.16, panX: 0.05, panY: 0.0, rotateDeg: 0 },
    cameraEnd: { scale: 1.48, panX: 0.12, panY: 0.0, rotateDeg: 0.3 },
    lighting: {
      brightness: 1.12,
      contrast: 1.14,
      saturate: 1.18,
      tintColor: '#7A4712',
      tintAlpha: 0.18,
      vignetteStrength: 0.44,
    },
    vfxPreset: 'storm_thunder',
    transitionIn: 'cross_dissolve',
    thunderPeakTime: 378,
    subtitleCues: [
      {
        id: 'cue-16',
        actIndex: 3,
        shotId: 'shot-16',
        startTime: 378,
        endTime: 396,
        zh: '洞天石扉，訇然中开。',
        pinyin: 'Dòngtiān shífēi, hōngrán zhōng kāi.',
        en: 'The colossal stone doors of the immortal cavern thunder wide open from the center.',
        note: 'Dongtian (洞天, Grotto-Heaven) in Daoist tradition refers to hidden luminous paradise worlds inside sacred mountains.',
      },
    ],
  },

  // ===================== ACT V (400 - 500s) =====================
  {
    id: 'shot-17',
    shotNumber: 17,
    actIndex: 4,
    startTime: 400,
    endTime: 425,
    titleZh: '青冥浩荡 · 不见其底',
    titleEn: 'Boundless Azure Cloud Abyss',
    cameraDirection: 'Grand Aerial Reveal Pull-Back · 70mm IMAX',
    plateKey: 'act5',
    cameraStart: { scale: 1.24, panX: 0.0, panY: 0.04, rotateDeg: 0 },
    cameraEnd: { scale: 1.05, panX: 0.0, panY: -0.02, rotateDeg: 0 },
    lighting: {
      brightness: 1.06,
      contrast: 1.06,
      saturate: 1.12,
      tintColor: '#4D3310',
      tintAlpha: 0.08,
      vignetteStrength: 0.32,
    },
    vfxPreset: 'celestial_gold',
    transitionIn: 'flash_cut',
    subtitleCues: [
      {
        id: 'cue-17',
        actIndex: 4,
        shotId: 'shot-17',
        startTime: 404,
        endTime: 421,
        zh: '青冥浩荡不见底，日月照耀金银台。',
        pinyin: 'Qīngmíng hàodàng bù jiàn dǐ, rìyuè zhàoyào jīnyíntái.',
        en: 'A boundless azure firmament stretches bottomless below, while sun and moon shine together on terraces of gold and silver.',
        note: 'Passing through the dark storm gorge into a simultaneous solar-and-lunar sky creates one of Chinese poetry’s greatest visual reversals.',
      },
    ],
  },
  {
    id: 'shot-18',
    shotNumber: 18,
    actIndex: 4,
    startTime: 425,
    endTime: 450,
    titleZh: '霓衣风马 · 云君来下',
    titleEn: 'Robed in Rainbows, Riding the Wind',
    cameraDirection: 'Sweeping Arc Across Celestial Pavilions · 50mm',
    plateKey: 'act5',
    cameraStart: { scale: 1.24, panX: -0.12, panY: -0.04, rotateDeg: -0.3 },
    cameraEnd: { scale: 1.32, panX: 0.12, panY: -0.06, rotateDeg: 0.3 },
    lighting: {
      brightness: 1.08,
      contrast: 1.08,
      saturate: 1.16,
      tintColor: '#664316',
      tintAlpha: 0.1,
      vignetteStrength: 0.34,
    },
    vfxPreset: 'celestial_gold',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-18',
        actIndex: 4,
        shotId: 'shot-18',
        startTime: 428,
        endTime: 446,
        zh: '霓为衣兮风为马，云之君兮纷纷而来下。',
        pinyin: 'Ní wéi yī xī fēng wéi mǎ, yún zhī jūn xī fēnfēn ér lái xià.',
        en: 'Clad in rainbow-silk robes, mounted upon the rushing winds, the Lords of the Clouds descend in radiant throngs.',
        note: 'Echoes Qu Yuan’s Nine Songs (九歌·云中君), transformed into high-Tang splendor and weightless celestial choreography.',
      },
    ],
  },
  {
    id: 'shot-19',
    shotNumber: 19,
    actIndex: 4,
    startTime: 450,
    endTime: 475,
    titleZh: '虎鼓鸾车 · 仙人如麻',
    titleEn: 'Tigers Pluck Zithers, Phoenixes Turn Chariots',
    cameraDirection: 'Ascending Orbit Across Jade Bridges · 40mm',
    plateKey: 'act5',
    cameraStart: { scale: 1.34, panX: 0.1, panY: 0.08, rotateDeg: 0.25 },
    cameraEnd: { scale: 1.2, panX: -0.06, panY: 0.02, rotateDeg: -0.2 },
    lighting: {
      brightness: 1.06,
      contrast: 1.1,
      saturate: 1.15,
      tintColor: '#543812',
      tintAlpha: 0.1,
      vignetteStrength: 0.36,
    },
    vfxPreset: 'celestial_gold',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-19',
        actIndex: 4,
        shotId: 'shot-19',
        startTime: 453,
        endTime: 471,
        zh: '虎鼓瑟兮鸾回车，仙之人兮列如麻。',
        pinyin: 'Hǔ gǔ sè xī luán huí chē, xiān zhī rén xī liè rú má.',
        en: 'Tigers strum the great zithers while mythic phoenixes wheel their chariots; countless immortals assemble in luminous ranks.',
        note: 'The apex of Li Bai’s dream vision—freedom, music, and transcendent fellowship far above courtly intrigue.',
      },
    ],
  },
  {
    id: 'shot-20',
    shotNumber: 20,
    actIndex: 4,
    startTime: 475,
    endTime: 500,
    titleZh: '魂悸魄动 · 梦境消散',
    titleEn: 'A Sudden Tremor Shakes the Dream',
    cameraDirection: 'Slow Vertigo Pull-Out Into Fading Mist · 35mm',
    plateKey: 'act5',
    cameraStart: { scale: 1.16, panX: 0.0, panY: -0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.3, panX: 0.02, panY: -0.06, rotateDeg: 0.6 },
    lighting: {
      brightness: 0.88,
      contrast: 1.12,
      saturate: 0.72,
      tintColor: '#172233',
      tintAlpha: 0.34,
      vignetteStrength: 0.62,
    },
    vfxPreset: 'celestial_gold',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-20',
        actIndex: 4,
        shotId: 'shot-20',
        startTime: 478,
        endTime: 496,
        zh: '忽魂悸以魄动，恍惊起而长嗟。',
        pinyin: 'Hū hún jì yǐ pò dòng, huǎng jīng qǐ ér cháng jiē.',
        en: 'Suddenly my spirit trembles and my soul recoils—I startle awake with a long, echoing sigh.',
        note: 'Without warning, the magnificent illusion shatters, returning the poet to solitary mortal dawn.',
      },
    ],
  },

  // ===================== ACT VI (500 - 615s) =====================
  {
    id: 'shot-21',
    shotNumber: 21,
    actIndex: 5,
    startTime: 500,
    endTime: 525,
    titleZh: '惟觉枕席 · 烟霞已失',
    titleEn: 'Only the Bamboo Mat & Ceramic Pillow Remain',
    cameraDirection: 'Quiet Chamber Pan From Bamboo Mat to Poet · 35mm',
    plateKey: 'act6',
    cameraStart: { scale: 1.24, panX: -0.12, panY: 0.08, rotateDeg: 0 },
    cameraEnd: { scale: 1.12, panX: 0.02, panY: 0.01, rotateDeg: 0 },
    lighting: {
      brightness: 0.96,
      contrast: 1.06,
      saturate: 0.94,
      tintColor: '#141E2B',
      tintAlpha: 0.14,
      vignetteStrength: 0.48,
    },
    vfxPreset: 'dawn_embers',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-21',
        actIndex: 5,
        shotId: 'shot-21',
        startTime: 504,
        endTime: 521,
        zh: '惟觉时之枕席，失向来之烟霞。',
        pinyin: 'Wéi jué shí zhī zhěn xí, shī xiànglái zhī yānxiá.',
        en: 'Only the pillow and woven mat of waking remain; all the mists and rosy clouds of a moment ago have vanished.',
        note: 'The stark juxtaposition of humble Tang chamber textures against the vanished golden palaces underlines the brevity of glory.',
      },
    ],
  },
  {
    id: 'shot-22',
    shotNumber: 22,
    actIndex: 5,
    startTime: 525,
    endTime: 550,
    titleZh: '万事东流 · 放鹿青崖',
    titleEn: 'All Things Flow Eastward · The White Deer',
    cameraDirection: 'Intimate Medium Push on Li Bai & Dawn Window · 50mm',
    plateKey: 'act6',
    cameraStart: { scale: 1.16, panX: 0.04, panY: -0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.3, panX: 0.1, panY: -0.04, rotateDeg: -0.15 },
    lighting: {
      brightness: 1.0,
      contrast: 1.06,
      saturate: 1.0,
      tintColor: '#2E1E10',
      tintAlpha: 0.1,
      vignetteStrength: 0.44,
    },
    vfxPreset: 'dawn_embers',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-22a',
        actIndex: 5,
        shotId: 'shot-22',
        startTime: 527,
        endTime: 537,
        zh: '世间行乐亦如此，古来万事东流水。',
        pinyin: 'Shìjiān xínglè yì rúcǐ, gǔlái wànshì dōng liúshuǐ.',
        en: 'All worldly pleasures vanish just like this; since antiquity, ten thousand affairs flow eastward like rivers.',
        note: 'Written around 745 CE after Li Bai’s disillusioned departure from the imperial Hanlin Academy in Chang’an.',
      },
      {
        id: 'cue-22b',
        actIndex: 5,
        shotId: 'shot-22',
        startTime: 538,
        endTime: 549,
        zh: '别君去兮何时还？且放白鹿青崖间，须行即骑访名山。',
        pinyin: 'Bié jūn qù xī héshí huán? Qiě fàng báilù qīngyá jiān, xū xíng jí qí fǎng míngshān.',
        en: 'Parting from you now, when shall I return? I leave my white deer grazing among the green cliffs; whenever I wish to journey, I shall mount it and visit the famed mountains.',
        note: 'Li Bai addressed this farewell song to his friends in Donglu (Shandong) before setting out south to Wu and Yue.',
      },
    ],
  },
  {
    id: 'shot-23',
    shotNumber: 23,
    actIndex: 5,
    startTime: 550,
    endTime: 575,
    titleZh: '安能摧眉 · 不事权贵',
    titleEn: 'Never Bow to the Mighty and Proud',
    cameraDirection: 'Resolute Portrait Hold & Slow Dawn Lift · 65mm',
    plateKey: 'act6',
    cameraStart: { scale: 1.32, panX: 0.11, panY: -0.05, rotateDeg: 0 },
    cameraEnd: { scale: 1.18, panX: -0.02, panY: -0.02, rotateDeg: 0 },
    lighting: {
      brightness: 1.05,
      contrast: 1.1,
      saturate: 1.05,
      tintColor: '#3B2814',
      tintAlpha: 0.08,
      vignetteStrength: 0.42,
    },
    vfxPreset: 'dawn_embers',
    transitionIn: 'cross_dissolve',
    subtitleCues: [
      {
        id: 'cue-23',
        actIndex: 5,
        shotId: 'shot-23',
        startTime: 553,
        endTime: 572,
        zh: '安能摧眉折腰事权贵，使我不得开心颜！',
        pinyin: 'Ān néng cuīméi zhéyāo shì quánguì, shǐ wǒ bùdé kāi xīnyán!',
        en: 'How could I ever bow my brow and bend my back to serve the mighty and proud, forfeiting an open heart and smiling face!',
        note: 'The immortal defiant climax of the poem—an enduring declaration of artistic integrity and personal liberty.',
      },
    ],
  },
  {
    id: 'shot-24',
    shotNumber: 24,
    actIndex: 5,
    startTime: 575,
    endTime: 615,
    titleZh: '尾声 · 演职员表',
    titleEn: 'Epilogue & Closing Credits',
    cameraDirection: 'Contemplative Window Drift to Misty Peaks · 35mm',
    plateKey: 'act6',
    cameraStart: { scale: 1.12, panX: -0.06, panY: -0.02, rotateDeg: 0 },
    cameraEnd: { scale: 1.04, panX: -0.1, panY: -0.04, rotateDeg: 0 },
    lighting: {
      brightness: 0.62,
      contrast: 1.06,
      saturate: 0.85,
      tintColor: '#07080A',
      tintAlpha: 0.48,
      vignetteStrength: 0.72,
    },
    vfxPreset: 'credits',
    transitionIn: 'cross_dissolve',
    subtitleCues: [],
  },
];

export const POEM_VERSES: SubtitleCue[] = FILM_SHOTS.flatMap(
  (shot) => shot.subtitleCues
);

export const SCORE_MOVEMENTS: ScoreMovement[] = [
  {
    actIndex: 0,
    roman: 'Movement I',
    titleZh: '沧海云霞 · 宫调序曲',
    titleEn: 'Overture of the Misty Sea (Gong Mode)',
    startTime: 0,
    endTime: 100,
    modeName: 'D Gong Pentatonic (D–E–F#–A–B)',
    keyRootHz: 146.83, // D3
    scaleSemitones: [0, 2, 4, 7, 9, 12, 14, 16, 19],
    bpm: 58,
    leadInstruments: ['Guqin 古琴', 'Xiao 洞箫', 'Bianzhong 编钟'],
    voiceMix: {
      guqin: 0.88,
      xiao: 0.82,
      erhu: 0.35,
      pipa: 0.15,
      bianzhong: 0.7,
      drum: 0.2,
    },
    description:
      'Solemn bronze Bianzhong bells open over a deep silk-string horizon, answered by resonant Guqin harmonics and a solitary bamboo Xiao drifting like ocean fog.',
  },
  {
    actIndex: 1,
    roman: 'Movement II',
    titleZh: '镜湖月影 · 羽调夜曲',
    titleEn: 'Nocturne on Mirror Lake (Yu Mode)',
    startTime: 100,
    endTime: 200,
    modeName: 'B Yu Pentatonic (B–D–E–F#–A)',
    keyRootHz: 123.47, // B2
    scaleSemitones: [0, 3, 5, 7, 10, 12, 15, 17, 19],
    bpm: 64,
    leadInstruments: ['Xiao 洞箫', 'Erhu 二胡', 'Guzheng 古筝'],
    voiceMix: {
      guqin: 0.92,
      xiao: 0.9,
      erhu: 0.72,
      pipa: 0.22,
      bianzhong: 0.3,
      drum: 0.08,
    },
    description:
      'Liquid Guzheng ripples mirror the silver moon on dark water while lyrical Erhu phrases and breathy Xiao melodies glide softly toward the Shanxi river gorge.',
  },
  {
    actIndex: 2,
    roman: 'Movement III',
    titleZh: '青云破晓 · 徵调登临',
    titleEn: 'Ascent to the Sea-Born Sun (Zhi Mode)',
    startTime: 200,
    endTime: 300,
    modeName: 'A Zhi Pentatonic (A–B–D–E–F#)',
    keyRootHz: 110.0, // A2
    scaleSemitones: [0, 2, 5, 7, 9, 12, 14, 17, 19],
    bpm: 78,
    leadInstruments: ['Dizi 笛子', 'Pipa 琵琶', 'Erhu 二胡'],
    voiceMix: {
      guqin: 0.74,
      xiao: 0.86,
      erhu: 0.78,
      pipa: 0.75,
      bianzhong: 0.45,
      drum: 0.32,
    },
    description:
      'Crisp Pipa rhythms trace Li Bai’s wooden clogs climbing stone cliffs; bright Dizi phrases soar as the crimson sunrise erupts over the cloud sea.',
  },
  {
    actIndex: 3,
    roman: 'Movement IV',
    titleZh: '霹雳石扉 · 变徵惊涛',
    titleEn: 'Tempest & The Cavern Rift (Bian-Zhi Mode)',
    startTime: 300,
    endTime: 400,
    modeName: 'E Shang-BianZhi (E–F#–A–B–C#–D#)',
    keyRootHz: 82.41, // E2
    scaleSemitones: [0, 2, 5, 6, 7, 10, 12, 14, 17],
    bpm: 104,
    leadInstruments: ['Tang Drum 堂鼓', 'Pipa 琵琶', 'Erhu 二胡'],
    voiceMix: {
      guqin: 0.45,
      xiao: 0.35,
      erhu: 0.85,
      pipa: 0.96,
      bianzhong: 0.65,
      drum: 1.0,
    },
    description:
      'Thundering Tang war drums and driving Pipa tremolos surge beneath sharp modal tension until a bronze-and-drum climax splits the mountain stone portal open.',
  },
  {
    actIndex: 4,
    roman: 'Movement V',
    titleZh: '金银仙阙 · 雅乐霓裳',
    titleEn: 'Procession of the Cloud Lords (Yayue Ensemble)',
    startTime: 400,
    endTime: 500,
    modeName: 'G Gong Yayue (G–A–B–D–E)',
    keyRootHz: 196.0, // G3
    scaleSemitones: [0, 2, 4, 7, 9, 12, 14, 16, 19],
    bpm: 74,
    leadInstruments: ['Bianzhong 编钟', 'Guzheng 古筝', 'Full Silk & Bamboo 丝竹合奏'],
    voiceMix: {
      guqin: 0.95,
      xiao: 0.88,
      erhu: 0.82,
      pipa: 0.62,
      bianzhong: 0.98,
      drum: 0.42,
    },
    description:
      'Radiant courtly Yayue harmonies blossom with cascading golden Guzheng sweeps, crystalline Bianzhong chimes, and ecstatic high silk strings.',
  },
  {
    actIndex: 5,
    roman: 'Movement VI',
    titleZh: '青崖白鹿 · 羽宫留别',
    titleEn: 'Awakening & The Unbowed Farewell (Rubato)',
    startTime: 500,
    endTime: 615,
    modeName: 'D Yu-Gong Lament (D–F–G–A–C)',
    keyRootHz: 146.83, // D3
    scaleSemitones: [0, 3, 5, 7, 10, 12, 15, 17, 19],
    bpm: 56,
    leadInstruments: ['Guqin 古琴', 'Erhu 二胡', 'Xiao 洞箫'],
    voiceMix: {
      guqin: 0.95,
      xiao: 0.85,
      erhu: 0.92,
      pipa: 0.3,
      bianzhong: 0.55,
      drum: 0.25,
    },
    description:
      'The celestial splendor dissolves into a lone candlelit Guqin and weeping Erhu; rising one final time in proud resonant chords before fading into mountain mist.',
  },
];
