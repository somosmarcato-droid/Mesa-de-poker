import { DEFAULT_PROFILE } from './rooms';
import { PlayerProfile } from './types';

const STORAGE_KEY = 'mesa_real_holdem_profile_v1';

export function loadProfile(): PlayerProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 18) : DEFAULT_PROFILE.name,
      player2Name:
        typeof parsed.player2Name === 'string' && parsed.player2Name.trim()
          ? parsed.player2Name.trim().slice(0, 18)
          : DEFAULT_PROFILE.player2Name,
      avatarId: typeof parsed.avatarId === 'string' ? parsed.avatarId : DEFAULT_PROFILE.avatarId,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0 ? Math.floor(parsed.coins) : DEFAULT_PROFILE.coins,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
      level: typeof parsed.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1 ? Math.floor(parsed.level) : 1,
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? Math.floor(parsed.losses) : 0,
      handsWon: typeof parsed.handsWon === 'number' && parsed.handsWon >= 0 ? Math.floor(parsed.handsWon) : 0,
      bestHandName: typeof parsed.bestHandName === 'string' ? parsed.bestHandName : '—',
      bestHandCategory: typeof parsed.bestHandCategory === 'number' ? parsed.bestHandCategory : -1,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      fourColorDeck: typeof parsed.fourColorDeck === 'boolean' ? parsed.fourColorDeck : false,
      turnSeconds: [0, 15, 25, 40].includes(parsed.turnSeconds ?? 25) ? (parsed.turnSeconds ?? 25) : 25,
      freeReloadCount: typeof parsed.freeReloadCount === 'number' && parsed.freeReloadCount >= 0 ? Math.floor(parsed.freeReloadCount) : 0,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage quota full or blocked
  }
}

export function clearProfile(): PlayerProfile {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return { ...DEFAULT_PROFILE };
}
