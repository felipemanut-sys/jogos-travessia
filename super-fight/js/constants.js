export const W = 1280;
export const H = 720;
export const GROUND_Y = 612;
export const GRAVITY = 2500;

export const ROUND_TIME = 99;
export const MAX_HP = 100;
export const MAX_SUPER = 100;
export const MAX_STUN = 100;

export const STORAGE_KEY = 'superfight_keys_v2';
export const SOUND_KEY = 'superfight_sound_v2';
export const MUSIC_KEY = 'superfight_music_v2';
export const RECORDS_KEY = 'superfight_records_v2';
export const SESSION_KEY = 'superfight_session_v2';

export const $ = (id) => document.getElementById(id);
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const rand = (a, b) => a + Math.random() * (b - a);
