import type { SkincareStep } from '../types';

export const SKINCARE_AM_STEPS: SkincareStep[] = [
  {
    id: 'am-1',
    title: 'Gentle Foaming / Salicylic (0.5–2%) or Niacinamide Cleanser',
    note: 'Massage gently for 60s, rinse with lukewarm water, pat dry with a clean towel.',
    timerSeconds: 60,
  },
  {
    id: 'am-2',
    title: 'Lightweight Oil-Free / Gel Moisturizer',
    note: 'Hyaluronic acid or niacinamide base to hydrate without clogging pores.',
    timerSeconds: 30,
  },
  {
    id: 'am-3',
    title: 'Broad-Spectrum SPF 50 Matte / Gel Sunscreen',
    note: 'Apply 2-finger rule even indoors near windows to prevent UV oil-oxidation.',
  },
];

export const SKINCARE_POST_WORKOUT_STEPS: SkincareStep[] = [
  {
    id: 'pw-1',
    title: 'Rinse Sweat Immediately After Workout',
    note: 'Don’t let sweat + sebum sit on skin after 10:30–12:00 training.',
    timerSeconds: 45,
  },
  {
    id: 'pw-2',
    title: 'Gentle Cleanser + Gel Moisturizer (+ SPF if stepping out)',
    note: 'Keep barrier calm; avoid harsh scrubbing.',
  },
];

export const SKINCARE_PM_STEPS: SkincareStep[] = [
  {
    id: 'pm-1',
    title: 'Gentle Cleanser',
    note: 'Remove daytime oil, sweat, sunscreen, and pollution (60s wash, lukewarm water).',
    timerSeconds: 60,
  },
  {
    id: 'pm-2',
    title: 'Treatment / Recovery Slot (Day-Specific)',
    note: 'Alternates between Niacinamide/2% BHA actives and barrier recovery.',
    timerSeconds: 30,
  },
  {
    id: 'pm-3',
    title: 'Lightweight Non-Comedogenic Gel Moisturizer',
    note: 'Seal hydration overnight before 01:00 AM sleep.',
  },
];

export const POSTURE_MICRO_DRILLS: { id: string; title: string; repsOrTime: string; detail: string }[] = [
  {
    id: 'pd-1',
    title: 'Chin Tucks',
    repsOrTime: '10 reps',
    detail: 'Pull chin straight back horizontally to fix forward-head "tech neck".',
  },
  {
    id: 'pd-2',
    title: 'Wall Angels / Scapular Squeezes',
    repsOrTime: '12 reps',
    detail: 'Open rounded shoulders and activate mid-back posture muscles.',
  },
  {
    id: 'pd-3',
    title: 'Jaw & Brow Unclench',
    repsOrTime: '30 sec',
    detail: 'Drop shoulders, part teeth slightly, relax forehead to prevent frown/clench lines.',
  },
  {
    id: 'pd-4',
    title: '20-20-20 Eye Rule',
    repsOrTime: '20 sec',
    detail: 'Look at something 20 feet away to reduce eye strain and squinting.',
  },
];

export const FACE_MASSAGE_STEPS: { id: string; title: string; seconds: number; detail: string }[] = [
  {
    id: 'fm-1',
    title: 'Neck Side-Stretches (Left & Right)',
    seconds: 60,
    detail: '30s per side. Gently tilt ear toward shoulder; keep opposite shoulder dropped.',
  },
  {
    id: 'fm-2',
    title: 'Jawline & Masseter Release',
    seconds: 60,
    detail: 'With clean hands + gel moisturizer, glide knuckles softly from chin to earlobes.',
  },
  {
    id: 'fm-3',
    title: 'Under-Eye & Brow Temple Massage',
    seconds: 60,
    detail: 'Light ring-finger taps under eyes and slow circular release at temples.',
  },
  {
    id: 'fm-4',
    title: 'Lymphatic Neck Sweep',
    seconds: 60,
    detail: 'Gentle downward strokes from behind ears down neck to collarbones (zero friction).',
  },
  {
    id: 'fm-5',
    title: 'Shoulder Drop & Nasal Breathing',
    seconds: 60,
    detail: 'Slow 4s inhale, 6s exhale to down-regulate nervous system.',
  },
];

export const GUT_HABITS: { id: string; label: string; note: string }[] = [
  {
    id: 'gut-1',
    label: 'Warm water upon waking at 09:00 AM (before caffeine/tea)',
    note: 'Gently wakes digestion and prevents morning acidity.',
  },
  {
    id: 'gut-2',
    label: 'Eat meals slowly & chew thoroughly (01:00 PM lunch, 09:00 PM dinner)',
    note: 'No coding or screens while eating.',
  },
  {
    id: 'gut-3',
    label: 'Avoid trigger foods today',
    note: 'Skip deep-fried/oily street food, excess dairy/sugar, spicy late-night snacks, or empty-stomach tea/coffee.',
  },
  {
    id: 'gut-4',
    label: '10-minute post-meal light walk after lunch & dinner',
    note: 'Supports gut motility and blunts post-meal blood sugar spikes.',
  },
  {
    id: 'gut-5',
    label: 'Creatine & heavy meals taken with food + plenty of water',
    note: 'Split large meals if heavy on stomach; never take creatine on an empty stomach.',
  },
];
