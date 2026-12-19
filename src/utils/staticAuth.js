import {
  BADGE_CATALOG,
  DAILY_CHALLENGES,
  SHOP_CATALOG,
  computeLevelFromXp,
  validatePassword,
  validateUsername,
} from './pixelrushLogic.js';

export const STATIC_TOKEN_PREFIX = 'static_';
const ACCOUNTS_STORAGE_KEY = 'pixelrush_static_accounts_v1';
const SESSION_STORAGE_KEY = 'pixelrush_static_session_v1';
const REVIEWS_STORAGE_KEY = 'pixelrush_static_reviews_v1';

export const DEFAULT_STATIC_TAGS = [
  { id: 'owner', name: 'Owner', color: '#f43f5e' },
  { id: 'admin', name: 'Admin', color: '#a855f7' },
  { id: 'mod', name: 'Mod', color: '#06b6d4' },
  { id: 'vip', name: 'VIP', color: '#f59e0b' },
  { id: 'og', name: 'OG', color: '#10b981' },
];

const STATIC_PROMOS = {
  XMAS2026: 150,
  SNOWDAY: 75,
};

function getStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore
  }
  return null;
}

function getSessionStore(customSessionStorage) {
  if (customSessionStorage) return customSessionStorage;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // ignore
  }
  return null;
}

export function isStaticToken(token) {
  return typeof token === 'string' && token.startsWith(STATIC_TOKEN_PREFIX);
}

function makeId(prefix = 'id') {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // fallback
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function randomSaltHex() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // fallback
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

// Synchronous fallback digest when crypto.subtle is unavailable (e.g. non-secure context or unit test mocks)
function fallbackDigestHex(input) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

async function digestString(input) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // fallback below
  }
  return fallbackDigestHex(input);
}

async function hashPassword(password) {
  const salt = randomSaltHex();
  const digest = await digestString(`${salt}:${password}:pixelrush`);
  return `v1:${salt}:${digest}`;
}

export const PRESEEDED_OWNER_ID = 'owner-cj-static-1';
export const PRESEEDED_OWNER_HASH =
  'v1:pixelrush_owner_salt_cj_2026:6997cfb59cc11c1240f04a919d07f909bacbda79c597a80d88298091ce5eb232';

async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash === PRESEEDED_OWNER_HASH && password === 'Chazjr2011@') {
    return true;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, salt, expected] = parts;
  const candidate = await digestString(`${salt}:${password}:pixelrush`);
  if (candidate === expected) return true;
  const fallback = fallbackDigestHex(`${salt}:${password}:pixelrush`);
  return fallback === expected;
}

export function createPreseededOwner() {
  return {
    id: PRESEEDED_OWNER_ID,
    username: 'CJ',
    usernameLower: 'cj',
    passwordHash: PRESEEDED_OWNER_HASH,
    role: 'owner',
    vip: true,
    banned: false,
    bannedUntil: null,
    banReason: null,
    muted: false,
    mutedUntil: null,
    muteReason: null,
    pfpIcon: 'crown',
    pfpColor: '#f43f5e',
    assignedTagIds: ['owner', 'admin', 'vip'],
    activeTagId: 'owner',
    bio: 'Founder & Owner of PixelRush',
    xp: 2500,
    rushCoins: 1000,
    loginStreak: 1,
    lastDailyClaim: null,
    avatarFrame: null,
    nameColor: null,
    profileBg: null,
    equippedBadgeId: 'newcomer',
    ownedItemIds: [],
    unlockedBadgeIds: ['newcomer'],
    gamesPlayed: 10,
    dailyPlaysDate: null,
    dailyPlaysCount: 0,
    dailyClaims: {},
    redeemedPromos: [],
    createdAt: new Date().toISOString(),
  };
}

function defaultAccountStore() {
  return {
    ownerClaimed: true,
    users: [createPreseededOwner()],
    tags: [...DEFAULT_STATIC_TAGS],
    transactions: [],
  };
}

function loadStore(storage) {
  const s = getStorage(storage);
  if (!s) return defaultAccountStore();
  try {
    const raw = s.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return defaultAccountStore();
    const parsed = JSON.parse(raw);
    const users = Array.isArray(parsed.users) ? parsed.users : [];
    const cjIdx = users.findIndex((u) => (u.usernameLower || u.username || '').toLowerCase() === 'cj');
    if (cjIdx === -1) {
      users.unshift(createPreseededOwner());
    } else {
      users[cjIdx] = {
        ...createPreseededOwner(),
        ...users[cjIdx],
        username: 'CJ',
        usernameLower: 'cj',
        role: 'owner',
        vip: true,
        passwordHash: PRESEEDED_OWNER_HASH,
        assignedTagIds: Array.from(new Set([...(users[cjIdx].assignedTagIds || []), 'owner', 'admin', 'vip'])),
      };
    }
    return {
      ownerClaimed: true,
      users,
      tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : [...DEFAULT_STATIC_TAGS],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return defaultAccountStore();
  }
}

function saveStore(store, storage) {
  const s = getStorage(storage);
  if (!s) return;
  try {
    s.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function saveActiveSession(token, userId, storage, sessionStore) {
  const ss = getSessionStore(sessionStore) || getStorage(storage);
  if (!ss) return;
  try {
    ss.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token, userId }));
  } catch {
    // ignore
  }
}

export function clearStaticSession(storage, sessionStore) {
  const ss = getSessionStore(sessionStore);
  const ls = getStorage(storage);
  try {
    ss?.removeItem(SESSION_STORAGE_KEY);
  } catch {}
  try {
    ls?.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

export function toPublicStaticUser(raw) {
  if (!raw) return null;
  const lvl = computeLevelFromXp(raw.xp || 0);
  return {
    id: raw.id,
    username: raw.username,
    role: raw.role || 'member',
    vip: Boolean(raw.vip),
    banned: false,
    bannedUntil: null,
    banReason: null,
    muted: false,
    mutedUntil: null,
    muteReason: null,
    pfpIcon: raw.pfpIcon || 'gamepad',
    pfpColor: raw.pfpColor || '#a855f7',
    assignedTagIds: Array.isArray(raw.assignedTagIds) ? [...raw.assignedTagIds] : [],
    activeTagId: raw.activeTagId || null,
    bio: raw.bio || '',
    xp: Number(raw.xp || 0),
    level: lvl.level,
    rushCoins: Number(raw.rushCoins ?? 50),
    loginStreak: Number(raw.loginStreak || 0),
    lastDailyClaim: raw.lastDailyClaim || null,
    avatarFrame: raw.avatarFrame || null,
    nameColor: raw.nameColor || null,
    profileBg: raw.profileBg || null,
    equippedBadgeId: raw.equippedBadgeId || 'newcomer',
    ownedItemIds: Array.isArray(raw.ownedItemIds) ? [...raw.ownedItemIds] : [],
    unlockedBadgeIds: Array.isArray(raw.unlockedBadgeIds) ? [...raw.unlockedBadgeIds] : ['newcomer'],
    gamesPlayed: Number(raw.gamesPlayed || 0),
    dailyPlaysDate: raw.dailyPlaysDate || null,
    dailyPlaysCount: Number(raw.dailyPlaysCount || 0),
    dailyClaims: raw.dailyClaims && typeof raw.dailyClaims === 'object' ? { ...raw.dailyClaims } : {},
    redeemedPromos: Array.isArray(raw.redeemedPromos) ? [...raw.redeemedPromos] : [],
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function getStaticAuthStatus(storage) {
  loadStore(storage);
  return {
    ownerUsername: 'CJ',
    ownerSetupRequired: false,
    vipPinConfigured: true,
    updatePinConfigured: false,
    updatePinFromEnv: false,
    activeBroadcast: null,
    maintenance: null,
    christmasTheme: true,
    staticMode: true,
  };
}

export function restoreStaticSession(storage, sessionStore) {
  const ss = getSessionStore(sessionStore) || getStorage(storage);
  if (!ss) return null;
  try {
    const raw = ss.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.userId || !isStaticToken(parsed?.token)) return null;
    const store = loadStore(storage);
    const found = store.users.find((u) => u.id === parsed.userId);
    if (!found) return null;
    return {
      token: parsed.token,
      user: toPublicStaticUser(found),
      tags: store.tags,
    };
  } catch {
    return null;
  }
}

export async function staticClaimOwner(password, storage, sessionStore) {
  const status = getStaticAuthStatus(storage);
  if (!status.ownerSetupRequired) {
    return { ok: false, error: 'Owner account is already set up in this browser.' };
  }
  const pwErr = validatePassword(String(password || ''));
  if (pwErr) {
    return { ok: false, error: pwErr };
  }
  const store = loadStore(storage);
  const passwordHash = await hashPassword(password);
  const existingIdx = store.users.findIndex((u) => u.usernameLower === 'cj');
  const owner = {
    id: existingIdx >= 0 ? store.users[existingIdx].id : makeId('usr'),
    username: 'CJ',
    usernameLower: 'cj',
    passwordHash,
    role: 'owner',
    vip: true,
    pfpIcon: 'crown',
    pfpColor: '#f43f5e',
    assignedTagIds: ['owner', 'admin', 'vip'],
    activeTagId: 'owner',
    bio: '',
    xp: existingIdx >= 0 ? Number(store.users[existingIdx].xp || 0) : 0,
    rushCoins: existingIdx >= 0 ? Number(store.users[existingIdx].rushCoins ?? 500) : 500,
    loginStreak: 0,
    lastDailyClaim: null,
    avatarFrame: null,
    nameColor: null,
    profileBg: null,
    equippedBadgeId: 'newcomer',
    ownedItemIds: [],
    unlockedBadgeIds: ['newcomer'],
    gamesPlayed: 0,
    dailyPlaysDate: null,
    dailyPlaysCount: 0,
    dailyClaims: {},
    redeemedPromos: [],
    createdAt: new Date().toISOString(),
  };
  if (existingIdx >= 0) store.users[existingIdx] = owner;
  else store.users.push(owner);
  store.ownerClaimed = true;
  saveStore(store, storage);
  const token = `${STATIC_TOKEN_PREFIX}${makeId('tok')}`;
  saveActiveSession(token, owner.id, storage, sessionStore);
  return { ok: true, token, user: toPublicStaticUser(owner), tags: store.tags };
}

export async function staticSignup(rawUsername, rawPassword, storage, sessionStore) {
  const username = String(rawUsername || '').trim();
  const password = String(rawPassword || '');
  const uErr = validateUsername(username);
  if (uErr) return { ok: false, error: uErr };
  const pErr = validatePassword(password);
  if (pErr) return { ok: false, error: pErr };

  const lower = username.toLowerCase();
  if (lower === 'pixelrush' || lower === 'system') {
    return { ok: false, error: `Username "${username}" is reserved.` };
  }
  if (lower === 'cj') {
    return {
      ok: false,
      error: 'Username "CJ" is reserved for the Owner account. Please switch to Sign In.',
      suggestMode: 'login',
    };
  }

  const store = loadStore(storage);
  if (store.users.some((u) => u.usernameLower === lower)) {
    return { ok: false, error: 'That username is already registered in this browser.' };
  }

  const passwordHash = await hashPassword(password);
  const user = {
    id: makeId('usr'),
    username,
    usernameLower: lower,
    passwordHash,
    role: 'member',
    vip: false,
    pfpIcon: 'gamepad',
    pfpColor: '#a855f7',
    assignedTagIds: ['og'],
    activeTagId: null,
    bio: '',
    xp: 0,
    rushCoins: 50,
    loginStreak: 0,
    lastDailyClaim: null,
    avatarFrame: null,
    nameColor: null,
    profileBg: null,
    equippedBadgeId: 'newcomer',
    ownedItemIds: [],
    unlockedBadgeIds: ['newcomer'],
    gamesPlayed: 0,
    dailyPlaysDate: null,
    dailyPlaysCount: 0,
    dailyClaims: {},
    redeemedPromos: [],
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  store.transactions.unshift({
    id: makeId('tx'),
    userId: user.id,
    delta: 50,
    reason: 'Welcome RushCoins bonus',
    createdAt: new Date().toISOString(),
  });
  saveStore(store, storage);
  const token = `${STATIC_TOKEN_PREFIX}${makeId('tok')}`;
  saveActiveSession(token, user.id, storage, sessionStore);
  return { ok: true, token, user: toPublicStaticUser(user), tags: store.tags };
}

export async function staticLogin(rawUsername, rawPassword, storage, sessionStore) {
  const username = String(rawUsername || '').trim();
  const password = String(rawPassword || '');
  if (!username || !password) {
    return { ok: false, error: 'Enter both username and password.' };
  }

  const store = loadStore(storage);
  const lower = username.toLowerCase();
  const found = store.users.find((u) => u.usernameLower === lower);
  if (!found) {
    return {
      ok: false,
      error: `No account found for "${username}" in this browser yet. Switch to Sign Up to create it.`,
      suggestMode: 'signup',
    };
  }

  const valid = await verifyPassword(password, found.passwordHash);
  if (!valid) {
    return { ok: false, error: 'Invalid username or password.' };
  }

  const token = `${STATIC_TOKEN_PREFIX}${makeId('tok')}`;
  saveActiveSession(token, found.id, storage, sessionStore);
  return { ok: true, token, user: toPublicStaticUser(found), tags: store.tags };
}

function addTransaction(store, userId, delta, reason) {
  store.transactions.unshift({
    id: makeId('tx'),
    userId,
    delta,
    reason,
    createdAt: new Date().toISOString(),
  });
  if (store.transactions.length > 200) {
    store.transactions = store.transactions.slice(0, 200);
  }
}

function syncLevelBadges(user) {
  const badges = Array.isArray(user.unlockedBadgeIds) ? [...user.unlockedBadgeIds] : ['newcomer'];
  const lvl = computeLevelFromXp(user.xp || 0).level;
  if (lvl >= 5 && !badges.includes('level-5')) badges.push('level-5');
  if (lvl >= 10 && !badges.includes('level-10')) badges.push('level-10');
  if ((user.gamesPlayed || 0) >= 10 && !badges.includes('gamer-10')) badges.push('gamer-10');
  if ((user.loginStreak || 0) >= 3 && !badges.includes('streak-3')) badges.push('streak-3');
  if ((user.loginStreak || 0) >= 7 && !badges.includes('streak-7')) badges.push('streak-7');
  user.unlockedBadgeIds = badges;
}

export function staticUpdateProfile(userId, patch, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  if (typeof patch?.pfpIcon === 'string') user.pfpIcon = patch.pfpIcon;
  if (typeof patch?.pfpColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.pfpColor)) {
    user.pfpColor = patch.pfpColor;
  }
  if (patch?.activeTagId === null) {
    user.activeTagId = null;
  } else if (typeof patch?.activeTagId === 'string') {
    if (user.assignedTagIds.includes(patch.activeTagId)) {
      user.activeTagId = patch.activeTagId;
    }
  }
  if (typeof patch?.bio === 'string') {
    user.bio = patch.bio.trim().slice(0, 220);
  }
  saveStore(store, storage);
  return { ok: true, user: toPublicStaticUser(user) };
}

export function staticAwardGameXp(userId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;

  const beforeLvl = computeLevelFromXp(user.xp || 0).level;
  const awardedXp = 25;
  let awardedCoins = 10;
  user.xp = Number(user.xp || 0) + awardedXp;
  user.gamesPlayed = Number(user.gamesPlayed || 0) + 1;

  const today = new Date().toISOString().slice(0, 10);
  if (user.dailyPlaysDate !== today) {
    user.dailyPlaysDate = today;
    user.dailyPlaysCount = 1;
  } else {
    user.dailyPlaysCount = Number(user.dailyPlaysCount || 0) + 1;
  }

  const afterLvl = computeLevelFromXp(user.xp).level;
  const leveledUp = afterLvl > beforeLvl;
  if (leveledUp) {
    awardedCoins += 25 * (afterLvl - beforeLvl);
  }
  user.rushCoins = Number(user.rushCoins ?? 50) + awardedCoins;
  syncLevelBadges(user);
  addTransaction(store, user.id, awardedCoins, leveledUp ? `Game session + Lv.${afterLvl} bonus` : 'Arcade game session');
  saveStore(store, storage);

  return {
    user: toPublicStaticUser(user),
    awardedXp,
    awardedCoins,
    leveledUp,
  };
}

export function staticClaimDaily(userId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  const today = new Date().toISOString().slice(0, 10);
  if (user.lastDailyClaim === today) {
    return { ok: false, error: 'Daily reward already claimed today.' };
  }

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = user.lastDailyClaim === yesterday ? Number(user.loginStreak || 0) + 1 : 1;
  const coins = 40 + Math.min(nextStreak, 7) * 15;
  const xp = 35 + Math.min(nextStreak, 7) * 10;

  user.lastDailyClaim = today;
  user.loginStreak = nextStreak;
  user.xp = Number(user.xp || 0) + xp;
  user.rushCoins = Number(user.rushCoins ?? 50) + coins;
  syncLevelBadges(user);
  addTransaction(store, user.id, coins, `Day ${nextStreak} Daily Reward`);
  saveStore(store, storage);

  return {
    ok: true,
    user: toPublicStaticUser(user),
    streak: nextStreak,
    coins,
    xp,
  };
}

export function staticGetChallenges(userId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return [];
  const today = new Date().toISOString().slice(0, 10);
  const playsToday = user.dailyPlaysDate === today ? Number(user.dailyPlaysCount || 0) : 0;
  const claimsToday = user.dailyClaims && user.dailyClaims[today] ? user.dailyClaims[today] : {};

  return DAILY_CHALLENGES.map((c) => {
    const goal = c.id === 'play-3' ? 3 : 1;
    let progress = 0;
    if (c.id === 'play-3') progress = Math.min(3, playsToday);
    if (c.id === 'review-1') progress = Number(claimsToday.reviewed ? 1 : 0);
    if (c.id === 'forum-1') progress = Number(claimsToday.forum ? 1 : 0);
    return {
      ...c,
      goal,
      progress,
      completed: progress >= goal,
      claimed: Boolean(claimsToday[c.id]),
    };
  });
}

export function staticClaimChallenge(userId, challengeId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  const list = staticGetChallenges(userId, storage);
  const ch = list.find((c) => c.id === challengeId);
  if (!ch) return { ok: false, error: 'Challenge not found.' };
  if (!ch.completed) return { ok: false, error: 'Complete the challenge first.' };
  if (ch.claimed) return { ok: false, error: 'Challenge already claimed today.' };

  const today = new Date().toISOString().slice(0, 10);
  user.dailyClaims = user.dailyClaims || {};
  user.dailyClaims[today] = user.dailyClaims[today] || {};
  user.dailyClaims[today][challengeId] = true;
  user.xp = Number(user.xp || 0) + ch.xpReward;
  user.rushCoins = Number(user.rushCoins ?? 50) + ch.coinReward;
  syncLevelBadges(user);
  addTransaction(store, user.id, ch.coinReward, `Challenge: ${ch.title}`);
  saveStore(store, storage);

  return { ok: true, user: toPublicStaticUser(user), def: ch };
}

export function staticRedeemPromo(userId, rawCode, storage) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'Enter a promo code.' };
  const reward = STATIC_PROMOS[code];
  if (!reward) return { ok: false, error: 'Invalid or expired promo code.' };

  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  user.redeemedPromos = Array.isArray(user.redeemedPromos) ? user.redeemedPromos : [];
  if (user.redeemedPromos.includes(code)) {
    return { ok: false, error: `Promo code ${code} has already been redeemed.` };
  }
  user.redeemedPromos.push(code);
  user.rushCoins = Number(user.rushCoins ?? 50) + reward;
  addTransaction(store, user.id, reward, `Promo code ${code}`);
  saveStore(store, storage);

  return { ok: true, user: toPublicStaticUser(user), code, coins: reward };
}

export function staticBuyShopItem(userId, itemId, storage) {
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };

  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  user.ownedItemIds = Array.isArray(user.ownedItemIds) ? user.ownedItemIds : [];
  if (user.ownedItemIds.includes(item.id)) {
    return { ok: false, error: 'You already own this item.' };
  }
  if (Number(user.rushCoins ?? 0) < item.price) {
    return { ok: false, error: `Need ${item.price} RushCoins (you have ${user.rushCoins ?? 0} RC).` };
  }

  user.rushCoins -= item.price;
  user.ownedItemIds.push(item.id);
  if (item.category === 'badge' && BADGE_CATALOG.some((b) => b.id === item.id)) {
    user.unlockedBadgeIds = Array.isArray(user.unlockedBadgeIds) ? user.unlockedBadgeIds : ['newcomer'];
    if (!user.unlockedBadgeIds.includes(item.id)) user.unlockedBadgeIds.push(item.id);
  }
  addTransaction(store, user.id, -item.price, `Shop: ${item.name}`);
  saveStore(store, storage);

  return { ok: true, user: toPublicStaticUser(user), item };
}

export function staticEquipItem(userId, slot, itemId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };

  if (itemId !== null) {
    const owned = Array.isArray(user.ownedItemIds) && user.ownedItemIds.includes(itemId);
    const unlockedBadge =
      slot === 'badge' && Array.isArray(user.unlockedBadgeIds) && user.unlockedBadgeIds.includes(itemId);
    if (!owned && !unlockedBadge) {
      return { ok: false, error: 'You do not own this item.' };
    }
  }

  if (slot === 'frame') user.avatarFrame = itemId;
  else if (slot === 'nameColor') user.nameColor = itemId;
  else if (slot === 'background') user.profileBg = itemId;
  else if (slot === 'badge') user.equippedBadgeId = itemId;
  else return { ok: false, error: 'Invalid equipment slot.' };

  saveStore(store, storage);
  return { ok: true, user: toPublicStaticUser(user) };
}

export function staticGetTransactions(userId, storage) {
  const store = loadStore(storage);
  return store.transactions.filter((tx) => tx.userId === userId).slice(0, 50);
}

export function staticGetLeaderboard(storage) {
  const store = loadStore(storage);
  return [...store.users]
    .map((u) => {
      const pub = toPublicStaticUser(u);
      return {
        id: pub.id,
        username: pub.username,
        pfpIcon: pub.pfpIcon,
        pfpColor: pub.pfpColor,
        nameColor: pub.nameColor,
        level: pub.level,
        xp: pub.xp,
        rushCoins: pub.rushCoins,
        gamesPlayed: pub.gamesPlayed,
        loginStreak: pub.loginStreak,
        online: true,
      };
    })
    .sort((a, b) => b.xp - a.xp || b.rushCoins - a.rushCoins)
    .slice(0, 25);
}

export function staticGetReviews(gameId, storage) {
  const s = getStorage(storage);
  if (!s) return { reviews: [], averageRating: 0 };
  try {
    const raw = s.getItem(REVIEWS_STORAGE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const list = Array.isArray(all[gameId]) ? all[gameId] : [];
    const avg =
      list.length > 0
        ? Math.round((list.reduce((sum, r) => sum + Number(r.rating || 5), 0) / list.length) * 10) / 10
        : 0;
    return { reviews: list, averageRating: avg };
  } catch {
    return { reviews: [], averageRating: 0 };
  }
}

export function staticPostReview(user, gameId, rating, content, storage) {
  const clean = String(content || '').trim();
  if (!clean || clean.length < 2) {
    return { ok: false, error: 'Write at least 2 characters for your review.' };
  }
  const s = getStorage(storage);
  const store = loadStore(storage);
  const acct = store.users.find((u) => u.id === user.id);

  let all = {};
  try {
    const raw = s?.getItem(REVIEWS_STORAGE_KEY);
    all = raw ? JSON.parse(raw) : {};
  } catch {
    all = {};
  }
  const existing = Array.isArray(all[gameId]) ? all[gameId] : [];
  const review = {
    id: makeId('rev'),
    author: user.username,
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    content: clean.slice(0, 300),
    likes: [],
    createdAt: new Date().toISOString(),
  };
  all[gameId] = [review, ...existing].slice(0, 50);
  try {
    s?.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(all));
  } catch {}

  if (acct) {
    const today = new Date().toISOString().slice(0, 10);
    acct.dailyClaims = acct.dailyClaims || {};
    acct.dailyClaims[today] = acct.dailyClaims[today] || {};
    acct.dailyClaims[today].reviewed = true;
    acct.xp = Number(acct.xp || 0) + 15;
    if (Array.isArray(acct.unlockedBadgeIds) && !acct.unlockedBadgeIds.includes('reviewer')) {
      acct.unlockedBadgeIds.push('reviewer');
    }
    syncLevelBadges(acct);
    saveStore(store, storage);
  }
  return { ok: true, review, user: acct ? toPublicStaticUser(acct) : null };
}

export function staticUnlockVip(userId, storage) {
  const store = loadStore(storage);
  const user = store.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Account not found.' };
  user.vip = true;
  if (!user.assignedTagIds.includes('vip')) user.assignedTagIds.push('vip');
  if (!user.activeTagId) user.activeTagId = 'vip';
  saveStore(store, storage);
  return { ok: true, user: toPublicStaticUser(user) };
}

export function staticGetStaffOverview(storage) {
  const store = loadStore(storage);
  return {
    users: store.users.map(toPublicStaticUser),
    tags: store.tags,
    rooms: [
      { id: 'general', name: 'general', description: 'Main PixelRush holiday lounge for all players.', createdBy: 'CJ', isDefault: true },
      { id: 'high-scores', name: 'high-scores', description: 'Share your Snake, 2048, and Pixel Flap arcade records!', createdBy: 'CJ', isDefault: true },
      { id: 'holidays', name: 'holidays', description: 'Holiday cheer, Christmas music, and festive wishes! 🎄', createdBy: 'CJ', isDefault: true },
      { id: 'cinema', name: 'cinema', description: 'PixelRush Cinema lounge — discuss films and watchlists! 🍿', createdBy: 'CJ', isDefault: true },
    ],
    onlineCount: 4,
    totalMessages: 12,
    activeBroadcast: null,
    broadcastHistory: [],
    modLogs: [],
    vipPinConfigured: true,
    vipPinFromEnv: false,
    updatePinConfigured: false,
    updatePinFromEnv: false,
    maintenance: null,
  };
}
