const SOUND_FILES = {
  // Core UI & navigation
  age: '/assets/aistudio/a16_sndAgeButton_d0646dd5_d0646dd5.wav',
  tap: '/assets/aistudio/Click_1f6f537a_1f6f537a.wav',
  choice: '/assets/aistudio/a16_sndChoiceButton_fc241568_fc241568.wav',
  dismiss: '/assets/aistudio/a16_sndDismissButton_5d2bc8cd_5d2bc8cd.wav',
  menuOpen: '/assets/aistudio/a16_sndMainScreenToList_89dbb012_89dbb012.wav',
  sublist: '/assets/aistudio/a16_sndSublist_3de9a57b_3de9a57b.wav',
  row: '/assets/aistudio/a16_sndTableCellButton_a761a3a6_a761a3a6.wav',
  toolbar: '/assets/aistudio/a16_sndToolbarButton_2f936e8d_2f936e8d.wav',
  hyperlink: '/assets/aistudio/a16_sndHyperlinkButton_6644b31b_6644b31b.wav',
  menuBtn: '/assets/aistudio/a16_sndMenuButton_76f11058_76f11058.wav',
  dropdown: '/assets/aistudio/a16_sndDropDownMenu_dd80a38f_dd80a38f.wav',
  popupOpen: '/assets/aistudio/Popup_Open_cdfeb85f_cdfeb85f.wav',
  popupClose: '/assets/aistudio/Popup_Close_ae6ec59b_ae6ec59b.wav',
  interact: '/assets/aistudio/Interact_b6cf6575_b6cf6575.wav',
  bounds: '/assets/aistudio/Bounds_Reached_a6f064f6_a6f064f6.wav',

  // Scenarios & popups
  scenario: '/assets/aistudio/a16_sndScenarioAppears_3ebc4063_3ebc4063.wav',
  feedbackOpen: '/assets/aistudio/a16_sndFeedbackScenarioAppears_6e6975b4_6e6975b4.wav',
  feedbackDismiss: '/assets/aistudio/a16_sndFeedbackScenarioDismissed_d8b54487_d8b54487.wav',

  // Life events, awards & milestones
  birth: '/assets/aistudio/a16_sndBaby_151af334_151af334.wav',
  death: '/assets/aistudio/a16_sndDeath_539fb35a_539fb35a.wav',
  achievement: '/assets/aistudio/a16_sndAchievement_7f5a2fea_7f5a2fea.wav',
  reward: '/assets/aistudio/a16_sndRewardReveal_17ac7895_17ac7895.wav',
  chest: '/assets/aistudio/a16_sndChestOpen_7466b4ff_7466b4ff.wav',
  challengeActive: '/assets/aistudio/a16_sndChallengeActive_442069a0_442069a0.wav',
  challengeDone: '/assets/aistudio/a16_sndChallengeCompleted_cd79fcd5_cd79fcd5.wav',
  pray: '/assets/aistudio/a16_sndPray_83432af8_83432af8.wav',
  coin: '/assets/aistudio/a16_sndChaChing_231385f5_231385f5.wav',
  bankruptcy: '/assets/aistudio/a16_sndBankruptcy_f5251800_f5251800.wav',
  stamp: '/assets/aistudio/a16_sndStamp_be0f14d4_be0f14d4.wav',
  cops: '/assets/aistudio/a16_sndCops_e2332a63_e2332a63.wav',
  riot: '/assets/aistudio/a16_sndRiot_3853b491_3853b491.wav',
  damageMale: '/assets/aistudio/a16_sndDamageMale_7e6969a7_7e6969a7.wav',
  damageFemale: '/assets/aistudio/a16_sndDamageFemale_7ffe9e90_7ffe9e90.wav',
  dice: '/assets/aistudio/a16_sndDice_86d5766c_86d5766c.wav',
  plane: '/assets/aistudio/a16_sndPlane_6f5eaf71_6f5eaf71.wav',
  car: '/assets/aistudio/a16_sndCar_a5479ce3_a5479ce3.wav',
  boat: '/assets/aistudio/a16_sndBoat_aeac089b_aeac089b.wav',
  book: '/assets/aistudio/a16_sndBookPageFlip_b8fdbf10_b8fdbf10.wav',
  highFive: '/assets/aistudio/a16_sndHighFive_bb3d3e12_bb3d3e12.wav',
  hookupFemale: '/assets/aistudio/a16_sndHookupFemale_ade43d7b_ade43d7b.wav',
  hookupMale: '/assets/aistudio/a16_sndHookupMale_316c87bc_316c87bc.wav',
  boost: '/assets/aistudio/a16_sndBoost_1da20913_1da20913.wav',
  starburst: '/assets/aistudio/a16_sndStarburst_cddca412_cddca412.wav',
  curse: '/assets/aistudio/a16_sndCurse_2ebeb737_2ebeb737.wav',
  royal: '/assets/aistudio/a16_sndRoyalTrumpet_ddaf4079_ddaf4079.wav',
  bugleSuccess: '/assets/aistudio/a16_sndBugleSuccess_d7d98c22_d7d98c22.wav',

  // Pets
  dog: '/assets/aistudio/a16_sndPetDog_0499835a_0499835a.wav',
  bark: '/assets/aistudio/a16_sndBark_72efae46_72efae46.wav',
  dogDiscipline: '/assets/aistudio/a16_sndPetDogDiscipline_34cf9fd8_34cf9fd8.wav',
  cat: '/assets/aistudio/a16_sndPetCat_14a14af3_14a14af3.wav',
  bird: '/assets/aistudio/a16_sndPetBird_15b36579_15b36579.wav',
} as const;

export type SoundKey = keyof typeof SOUND_FILES;

const bufferCache = new Map<SoundKey, AudioBuffer>();
const pendingLoads = new Map<SoundKey, Promise<AudioBuffer | null>>();
let audioCtx: AudioContext | null = null;
let globalMuted = false;

export function setAudioMuted(muted: boolean) {
  globalMuted = muted;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtx && AudioCtor) {
      audioCtx = new AudioCtor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

async function loadBuffer(key: SoundKey): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(key);
  if (cached) return cached;

  const inflight = pendingLoads.get(key);
  if (inflight) return inflight;

  const ctx = getCtx();
  if (!ctx) return null;

  const p = fetch(SOUND_FILES[key])
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((data) => (data ? ctx.decodeAudioData(data) : null))
    .then((buf) => {
      if (buf) bufferCache.set(key, buf);
      pendingLoads.delete(key);
      return buf;
    })
    .catch(() => {
      pendingLoads.delete(key);
      return null;
    });

  pendingLoads.set(key, p);
  return p;
}

function playFallbackElement(key: SoundKey, volume: number) {
  try {
    const el = new Audio(SOUND_FILES[key]);
    el.volume = Math.max(0, Math.min(1, volume));
    el.play().catch(() => {});
  } catch {
    // ignore autoplay/audio errors
  }
}

function playSound(key: SoundKey, muted?: boolean, volume = 0.85) {
  if (typeof window === 'undefined') return;
  if (muted ?? globalMuted) return;

  const ctx = getCtx();
  const cached = bufferCache.get(key);
  if (ctx && cached) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      if (volume !== 1) {
        const gain = ctx.createGain();
        gain.gain.value = Math.max(0, Math.min(1, volume));
        src.connect(gain);
        gain.connect(ctx.destination);
      } else {
        src.connect(ctx.destination);
      }
      src.start(0);
      return;
    } catch {
      // fall through to HTMLAudioElement
    }
  }

  playFallbackElement(key, volume);
  if (ctx && !cached) {
    void loadBuffer(key);
  }
}

const CORE_PRELOAD: SoundKey[] = [
  'age',
  'tap',
  'choice',
  'dismiss',
  'menuOpen',
  'sublist',
  'row',
  'toolbar',
  'hyperlink',
  'menuBtn',
  'popupOpen',
  'popupClose',
  'scenario',
  'feedbackOpen',
  'feedbackDismiss',
  'coin',
  'stamp',
  'achievement',
  'birth',
];

let preloaded = false;
export function preloadCoreAudio() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  CORE_PRELOAD.forEach((k) => {
    void loadBuffer(k);
  });
}

export const sfx = {
  play: (key: SoundKey, muted?: boolean, volume = 0.85) => playSound(key, muted, volume),

  // Core UI & navigation
  age: (muted?: boolean) => playSound('age', muted, 0.9),
  tap: (muted?: boolean) => playSound('tap', muted, 0.8),
  choice: (muted?: boolean) => playSound('choice', muted, 0.85),
  dismiss: (muted?: boolean) => playSound('dismiss', muted, 0.85),
  menuOpen: (muted?: boolean) => playSound('menuOpen', muted, 0.85),
  sublist: (muted?: boolean) => playSound('sublist', muted, 0.85),
  row: (muted?: boolean) => playSound('row', muted, 0.78),
  toolbar: (muted?: boolean) => playSound('toolbar', muted, 0.82),
  hyperlink: (muted?: boolean) => playSound('hyperlink', muted, 0.82),
  menuBtn: (muted?: boolean) => playSound('menuBtn', muted, 0.85),
  dropdown: (muted?: boolean) => playSound('dropdown', muted, 0.8),
  popupOpen: (muted?: boolean) => playSound('popupOpen', muted, 0.82),
  close: (muted?: boolean) => playSound('popupClose', muted, 0.82),
  interact: (muted?: boolean) => playSound('interact', muted, 0.85),
  bounds: (muted?: boolean) => playSound('bounds', muted, 0.75),

  // Scenarios & popups
  card: (muted?: boolean) => playSound('scenario', muted, 0.85),
  scenario: (muted?: boolean) => playSound('scenario', muted, 0.85),
  feedbackOpen: (muted?: boolean) => playSound('feedbackOpen', muted, 0.82),
  feedbackDismiss: (muted?: boolean) => playSound('feedbackDismiss', muted, 0.78),

  // Life events, awards & outcomes
  birth: (muted?: boolean) => playSound('birth', muted, 0.85),
  death: (muted?: boolean) => playSound('death', muted, 0.9),
  good: (muted?: boolean) => playSound('feedbackOpen', muted, 0.82),
  win: (muted?: boolean) => playSound('achievement', muted, 0.9),
  achievement: (muted?: boolean) => playSound('achievement', muted, 0.9),
  reward: (muted?: boolean) => playSound('reward', muted, 0.88),
  chest: (muted?: boolean) => playSound('chest', muted, 0.88),
  challengeActive: (muted?: boolean) => playSound('challengeActive', muted, 0.85),
  challengeDone: (muted?: boolean) => playSound('challengeDone', muted, 0.9),
  pray: (muted?: boolean) => playSound('pray', muted, 0.85),
  coin: (muted?: boolean) => playSound('coin', muted, 0.88),
  bankruptcy: (muted?: boolean) => playSound('bankruptcy', muted, 0.88),
  stamp: (muted?: boolean) => playSound('stamp', muted, 0.86),
  bad: (muted?: boolean) => playSound('curse', muted, 0.78),
  alert: (muted?: boolean) => playSound('cops', muted, 0.85),
  cops: (muted?: boolean) => playSound('cops', muted, 0.88),
  riot: (muted?: boolean) => playSound('riot', muted, 0.85),
  damage: (gender?: 'M' | 'F', muted?: boolean) =>
    playSound(gender === 'F' ? 'damageFemale' : 'damageMale', muted, 0.85),
  dice: (muted?: boolean) => playSound('dice', muted, 0.85),
  plane: (muted?: boolean) => playSound('plane', muted, 0.85),
  car: (muted?: boolean) => playSound('car', muted, 0.85),
  boat: (muted?: boolean) => playSound('boat', muted, 0.85),
  book: (muted?: boolean) => playSound('book', muted, 0.85),
  highFive: (muted?: boolean) => playSound('highFive', muted, 0.85),
  hookup: (gender?: 'M' | 'F', muted?: boolean) =>
    playSound(gender === 'F' ? 'hookupFemale' : 'hookupMale', muted, 0.85),
  boost: (muted?: boolean) => playSound('boost', muted, 0.85),
  starburst: (muted?: boolean) => playSound('starburst', muted, 0.85),
  royal: (muted?: boolean) => playSound('royal', muted, 0.88),
  bugleSuccess: (muted?: boolean) => playSound('bugleSuccess', muted, 0.85),

  // Pets
  pet: (kind: string, muted?: boolean) => {
    const k = kind.toLowerCase();
    if (k.includes('dog')) playSound(Math.random() < 0.5 ? 'dog' : 'bark', muted, 0.85);
    else if (k.includes('cat')) playSound('cat', muted, 0.85);
    else if (k.includes('bird')) playSound('bird', muted, 0.85);
    else playSound('interact', muted, 0.8);
  },
  dogDiscipline: (muted?: boolean) => playSound('dogDiscipline', muted, 0.85),
};
