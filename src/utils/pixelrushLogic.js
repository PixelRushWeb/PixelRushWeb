export const THEME_PRESETS = [
    {
        id: 'christmas-evergreen',
        name: 'Christmas Evergreen (Default)',
        settings: {
            presetId: 'christmas-evergreen',
            primary: '#dc2626',
            secondary: '#f59e0b',
            canvas: '#08120e',
            surface: '#0f1f18',
            elevated: '#162b22',
            border: '#254437',
            textPrimary: '#f7faf8',
            textSecondary: '#c1d6cc',
            textMuted: '#82a394',
        },
    },
    {
        id: 'candy-cane-frost',
        name: 'Candy Cane Frost',
        settings: {
            presetId: 'candy-cane-frost',
            primary: '#e11d48',
            secondary: '#38bdf8',
            canvas: '#09111a',
            surface: '#101d2c',
            elevated: '#182b40',
            border: '#284563',
            textPrimary: '#f8fbff',
            textSecondary: '#c2d4e8',
            textMuted: '#819cb8',
        },
    },
    {
        id: 'golden-hearth',
        name: 'Golden Hearth',
        settings: {
            presetId: 'golden-hearth',
            primary: '#f59e0b',
            secondary: '#ef4444',
            canvas: '#120d08',
            surface: '#1c140c',
            elevated: '#291d12',
            border: '#473320',
            textPrimary: '#fffaf0',
            textSecondary: '#dcc9b2',
            textMuted: '#a68e74',
        },
    },
    {
        id: 'neon-purple-red',
        name: 'Neon Purple & Red',
        settings: {
            presetId: 'neon-purple-red',
            primary: '#a855f7',
            secondary: '#f43f5e',
            canvas: '#0d0a14',
            surface: '#151021',
            elevated: '#1e1630',
            border: '#2f224b',
            textPrimary: '#f6f3fc',
            textSecondary: '#b7accf',
            textMuted: '#8477a1',
        },
    },
    {
        id: 'cyber-emerald',
        name: 'Acid Emerald',
        settings: {
            presetId: 'cyber-emerald',
            primary: '#10b981',
            secondary: '#06b6d4',
            canvas: '#07110e',
            surface: '#0d1c17',
            elevated: '#142922',
            border: '#224237',
            textPrimary: '#f0fdf9',
            textSecondary: '#a6cfc2',
            textMuted: '#6fa090',
        },
    },
    {
        id: 'cobalt-night',
        name: 'Cobalt Night',
        settings: {
            presetId: 'cobalt-night',
            primary: '#3b82f6',
            secondary: '#a855f7',
            canvas: '#080c15',
            surface: '#101626',
            elevated: '#172138',
            border: '#283659',
            textPrimary: '#f1f5ff',
            textSecondary: '#aeb9d6',
            textMuted: '#7684a8',
        },
    },
];
export const DEFAULT_THEME = THEME_PRESETS[0].settings;
export const DEFAULT_FEATURES = {
    chat: true,
    music: true,
    soundboard: true,
    forums: true,
    tournaments: true,
    shop: true,
    reviews: true,
    tickets: true,
    ai: true,
    snowfall: true,
    registrations: true,
};
export function isValidHexColor(value) {
    return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}
export function sanitizeTheme(raw) {
    if (!raw || typeof raw !== 'object')
        return DEFAULT_THEME;
    const r = raw;
    const pick = (key) => typeof r[key] === 'string' && isValidHexColor(r[key])
        ? r[key].trim()
        : DEFAULT_THEME[key];
    return {
        presetId: typeof r.presetId === 'string' ? r.presetId : 'custom',
        primary: pick('primary'),
        secondary: pick('secondary'),
        canvas: pick('canvas'),
        surface: pick('surface'),
        elevated: pick('elevated'),
        border: pick('border'),
        textPrimary: pick('textPrimary'),
        textSecondary: pick('textSecondary'),
        textMuted: pick('textMuted'),
    };
}
export function applyThemeToRoot(theme) {
    const root = document.documentElement;
    root.style.setProperty('--bg-canvas', theme.canvas);
    root.style.setProperty('--bg-surface', theme.surface);
    root.style.setProperty('--bg-elevated', theme.elevated);
    root.style.setProperty('--border-subtle', theme.border);
    root.style.setProperty('--text-primary', theme.textPrimary);
    root.style.setProperty('--text-secondary', theme.textSecondary);
    root.style.setProperty('--text-muted', theme.textMuted);
    root.style.setProperty('--accent-primary', theme.primary);
    root.style.setProperty('--accent-secondary', theme.secondary);
}
export const PFP_ICONS = [
    { id: 'gamepad', label: 'Gamepad' },
    { id: 'crown', label: 'Crown' },
    { id: 'flame', label: 'Flame' },
    { id: 'zap', label: 'Bolt' },
    { id: 'star', label: 'Star' },
    { id: 'shield', label: 'Shield' },
    { id: 'headphones', label: 'Headset' },
    { id: 'ghost', label: 'Ghost' },
    { id: 'rocket', label: 'Rocket' },
    { id: 'sword', label: 'Sword' },
];
export const PFP_COLORS = [
    '#dc2626',
    '#10b981',
    '#f59e0b',
    '#a855f7',
    '#f43f5e',
    '#38bdf8',
    '#c026d3',
    '#ec4899',
    '#3b82f6',
    '#6366f1',
];
// XP & Level System
export function xpForLevel(level) {
    const safeLvl = Math.max(1, Math.floor(level));
    return 100 + (safeLvl - 1) * 75;
}
export function computeLevelFromXp(xp) {
    let remaining = Math.max(0, Math.floor(xp));
    let level = 1;
    while (remaining >= xpForLevel(level) && level < 200) {
        remaining -= xpForLevel(level);
        level += 1;
    }
    const needed = xpForLevel(level);
    return {
        level,
        currentLevelXp: remaining,
        nextLevelXp: needed,
        progressPct: Math.min(100, Math.round((remaining / needed) * 100)),
    };
}
// RushCoins Shop & Badge Catalogs
export const SHOP_CATALOG = [
    {
        id: 'frame-holly',
        name: 'Holly Wreath Ring',
        category: 'frame',
        price: 120,
        preview: 'linear-gradient(135deg, #16a34a, #dc2626)',
        rarity: 'Common',
        description: 'Festive evergreen and cranberry avatar border.',
    },
    {
        id: 'frame-frost',
        name: 'Frosted Ice Halo',
        category: 'frame',
        price: 250,
        preview: 'linear-gradient(135deg, #38bdf8, #e0f2fe)',
        rarity: 'Rare',
        description: 'Glowing arctic crystal border for winter players.',
    },
    {
        id: 'frame-gold-star',
        name: 'North Star Gold',
        category: 'frame',
        price: 500,
        preview: 'linear-gradient(135deg, #f59e0b, #fef08a)',
        rarity: 'Epic',
        description: 'Radiant champagne-gold avatar frame.',
    },
    {
        id: 'frame-santa-crown',
        name: 'Holiday Legend Frame',
        category: 'frame',
        price: 900,
        preview: 'linear-gradient(135deg, #dc2626, #f59e0b, #10b981)',
        rarity: 'Legendary',
        description: 'Animated tri-tone festive champion border.',
    },
    {
        id: 'name-crimson',
        name: 'Cranberry Red Name',
        category: 'nameColor',
        price: 100,
        preview: '#ef4444',
        rarity: 'Common',
        description: 'Highlights your username in bright cranberry red.',
    },
    {
        id: 'name-gold',
        name: 'Tinsel Gold Name',
        category: 'nameColor',
        price: 220,
        preview: '#fbbf24',
        rarity: 'Rare',
        description: 'Shimmers your username in warm festive gold.',
    },
    {
        id: 'name-aurora',
        name: 'Aurora Mint Name',
        category: 'nameColor',
        price: 300,
        preview: '#34d399',
        rarity: 'Rare',
        description: 'Cool northern-lights emerald username tint.',
    },
    {
        id: 'name-ice',
        name: 'Glacier Blue Name',
        category: 'nameColor',
        price: 350,
        preview: '#38bdf8',
        rarity: 'Epic',
        description: 'Crisp winter-ice username glow.',
    },
    {
        id: 'bg-pine-night',
        name: 'Midnight Pine Banner',
        category: 'background',
        price: 180,
        preview: 'linear-gradient(135deg, #06281c, #14532d)',
        rarity: 'Common',
        description: 'Deep snow-dusted evergreen profile header.',
    },
    {
        id: 'bg-hearth',
        name: 'Fireplace Hearth',
        category: 'background',
        price: 320,
        preview: 'linear-gradient(135deg, #450a0a, #9a3412, #f59e0b)',
        rarity: 'Rare',
        description: 'Warm ember and crimson holiday backdrop.',
    },
    {
        id: 'bg-aurora',
        name: 'Polar Aurora Sky',
        category: 'background',
        price: 600,
        preview: 'linear-gradient(135deg, #0f172a, #047857, #38bdf8)',
        rarity: 'Epic',
        description: 'Northern lights shimmering across your profile.',
    },
    {
        id: 'badge-snowflake',
        name: 'First Snow Badge',
        category: 'badge',
        price: 150,
        preview: '#38bdf8',
        rarity: 'Common',
        description: 'Limited winter event profile badge.',
    },
    {
        id: 'badge-santa-vip',
        name: 'Sleigh Pilot Badge',
        category: 'badge',
        price: 450,
        preview: '#dc2626',
        rarity: 'Epic',
        description: 'Rare crimson badge for RushCoins collectors.',
    },
    {
        id: 'deco-candy',
        name: 'Candy Cane Charm',
        category: 'decoration',
        price: 140,
        preview: '#f43f5e',
        rarity: 'Common',
        description: 'Collectible holiday inventory charm.',
    },
    {
        id: 'deco-bell',
        name: 'Golden Jingle Bell',
        category: 'decoration',
        price: 280,
        preview: '#f59e0b',
        rarity: 'Rare',
        description: 'Classic festive decoration for your collection.',
    },
];
export const BADGE_CATALOG = [
    { id: 'newcomer', name: 'Pixel Rookie', color: '#10b981', description: 'Joined PixelRush.', rarity: 'Common' },
    { id: 'streak-3', name: 'Warming Up', color: '#f59e0b', description: 'Hit a 3-day login streak.', rarity: 'Common' },
    { id: 'streak-7', name: 'Holiday Regular', color: '#dc2626', description: 'Hit a 7-day login streak.', rarity: 'Rare' },
    { id: 'level-5', name: 'Arcade Pro', color: '#38bdf8', description: 'Reached Level 5.', rarity: 'Rare' },
    { id: 'level-10', name: 'Rush Legend', color: '#a855f7', description: 'Reached Level 10.', rarity: 'Epic' },
    { id: 'gamer-10', name: 'Session Grinder', color: '#fb7185', description: 'Launched 10 game sessions.', rarity: 'Common' },
    { id: 'reviewer', name: 'Game Critic', color: '#eab308', description: 'Posted a game review.', rarity: 'Common' },
    { id: 'social-star', name: 'Forum Voice', color: '#22c55e', description: 'Published a community forum post.', rarity: 'Common' },
    { id: 'badge-snowflake', name: 'First Snow', color: '#38bdf8', description: 'Winter shop exclusive badge.', rarity: 'Common' },
    { id: 'badge-santa-vip', name: 'Sleigh Pilot', color: '#dc2626', description: 'Rare RushCoins shop badge.', rarity: 'Epic' },
    { id: 'champ', name: 'Tournament Victor', color: '#facc15', description: 'Won a community tournament.', rarity: 'Legendary' },
];
export const DAILY_CHALLENGES = [
    {
        id: 'play-3',
        title: 'Arcade Warmup',
        description: 'Play 3 games today (25+ XP awarded automatically per play session).',
        xpReward: 75,
        coinReward: 40,
    },
    {
        id: 'review-1',
        title: 'Leave a Game Review',
        description: 'Rate and review any built-in game from the game player screen.',
        xpReward: 50,
        coinReward: 30,
    },
    {
        id: 'forum-1',
        title: 'Join the Conversation',
        description: 'Create a forum post or vote in a live community poll.',
        xpReward: 45,
        coinReward: 25,
    },
];
export const TICKET_CATEGORIES = [
    'General Support',
    'Account Problems',
    'Bug Reports',
    'Game Requests',
    'Staff Applications',
    'Ban Appeals',
    'Report a User',
    'Partnership Requests',
    'Creator Applications',
    'Technical Support',
];
export const DEPARTMENTS = [
    'Moderation',
    'Support Desk',
    'Events & Tournaments',
    'Game Curation',
    'Engineering',
    'Community Management',
];
// Smart automation spam detector
export function checkSpamText(text) {
    const clean = text.trim();
    if (!clean)
        return { flagged: false, reason: null };
    if (/(.)\1{9,}/i.test(clean)) {
        return { flagged: true, reason: 'Excessive repeated characters' };
    }
    const letters = clean.replace(/[^a-zA-Z]/g, '');
    if (letters.length >= 16) {
        const upper = clean.replace(/[^A-Z]/g, '').length;
        if (upper / letters.length > 0.85) {
            return { flagged: true, reason: 'Excessive all-caps shouting' };
        }
    }
    const linkCount = (clean.match(/https?:\/\/\S+/gi) || []).length;
    if (linkCount >= 3) {
        return { flagged: true, reason: 'Too many external links in one message' };
    }
    return { flagged: false, reason: null };
}
export function makeDmThreadKey(userA, userB) {
    const sorted = [userA.trim().toLowerCase(), userB.trim().toLowerCase()].sort();
    return `dm:${sorted[0]}::${sorted[1]}`;
}
export function validateUsername(username) {
    const trimmed = username.trim();
    if (trimmed.length < 2 || trimmed.length > 24) {
        return 'Username must be between 2 and 24 characters.';
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
        return 'Username can only use letters, numbers, underscores, and dashes.';
    }
    return null;
}
export function validatePassword(password) {
    if (password.length < 6 || password.length > 128) {
        return 'Password must be between 6 and 128 characters.';
    }
    return null;
}
export function validateSoundboardMaxUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed)
        return { ok: false, error: 'Paste a SoundboardMax embed code or URL.' };
    let candidate = trimmed;
    if (/<iframe\b/i.test(trimmed)) {
        const match = trimmed.match(/\bsrc\s*=\s*"([^"]*)"/i) ||
            trimmed.match(/\bsrc\s*=\s*'([^']*)'/i) ||
            trimmed.match(/\bsrc\s*=\s*([^\s>]+)/i);
        if (!match?.[1]) {
            return { ok: false, error: 'Could not find a src="..." URL in the iframe snippet.' };
        }
        candidate = match[1];
    }
    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            return { ok: false, error: 'Only https:// or http:// SoundboardMax URLs are allowed.' };
        }
        const host = parsed.hostname.toLowerCase();
        if (host !== 'soundboardmax.com' && !host.endsWith('.soundboardmax.com')) {
            return { ok: false, error: 'URL must be from soundboardmax.com.' };
        }
        return { ok: true, url: parsed.toString() };
    }
    catch {
        return { ok: false, error: 'Enter a valid SoundboardMax URL (e.g. https://soundboardmax.com/...).' };
    }
}
export const SYNTH_CATEGORIES = [
    'All',
    'Favorites',
    'Holiday',
    'Viral',
    'Hype',
    'Game',
    'Meme',
    'Sci-Fi',
    'Alert',
    'Utility',
];
export const SYNTH_SOUNDS = [
    { id: 'vineboom', label: 'Vine Boom', category: 'Viral', color: '#f43f5e', hotkey: 'Z' },
    { id: 'dramatic', label: 'Dramatic Reveal', category: 'Viral', color: '#a855f7', hotkey: 'X' },
    { id: 'plottwist', label: 'Plot Twist Sting', category: 'Viral', color: '#ec4899', hotkey: 'C' },
    { id: 'rewind', label: 'Record Rewind', category: 'Viral', color: '#c026d3', hotkey: 'V' },
    { id: 'sadviolin', label: 'Sad Synth Violin', category: 'Viral', color: '#8b5cf6' },
    { id: 'sparkle', label: 'Sparkle Transition', category: 'Viral', color: '#f59e0b' },
    { id: 'popclick', label: 'Bubble Pop', category: 'Viral', color: '#06b6d4' },
    { id: 'waitwhat', label: 'Suspicious Chime', category: 'Viral', color: '#ef4444' },
    { id: 'airhorn', label: 'Airhorn Blast', category: 'Hype', color: '#f43f5e', hotkey: '1' },
    { id: 'boom', label: 'Bass Drop', category: 'Hype', color: '#ef4444', hotkey: '2' },
    { id: 'clap', label: 'Crowd Clap', category: 'Hype', color: '#fb7185', hotkey: '3' },
    { id: 'cheer', label: 'Stadium Cheer', category: 'Hype', color: '#f97316', hotkey: '4' },
    { id: 'victory', label: 'Victory Fanfare', category: 'Game', color: '#a855f7', hotkey: '5' },
    { id: 'coin', label: 'Coin Pickup', category: 'Game', color: '#f59e0b', hotkey: '6' },
    { id: 'levelup', label: 'Level Up', category: 'Game', color: '#10b981', hotkey: '7' },
    { id: 'jump', label: 'Retro Jump', category: 'Game', color: '#3b82f6', hotkey: '8' },
    { id: 'powerup', label: 'Power Up', category: 'Game', color: '#22c55e', hotkey: '9' },
    { id: 'countdown', label: 'Race Start', category: 'Game', color: '#eab308', hotkey: '0' },
    { id: 'rimshot', label: 'Rimshot', category: 'Meme', color: '#ec4899', hotkey: 'Q' },
    { id: 'bruh', label: 'Low Thud', category: 'Meme', color: '#dc2626', hotkey: 'W' },
    { id: 'fail', label: 'Sad Horn', category: 'Meme', color: '#e11d48', hotkey: 'E' },
    { id: 'boing', label: 'Spring Boing', category: 'Meme', color: '#d946ef', hotkey: 'R' },
    { id: 'laser', label: 'Laser Zap', category: 'Sci-Fi', color: '#c026d3', hotkey: 'A' },
    { id: 'glitch', label: 'Glitch Hit', category: 'Sci-Fi', color: '#8b5cf6', hotkey: 'S' },
    { id: 'warp', label: 'Hyper Warp', category: 'Sci-Fi', color: '#6366f1', hotkey: 'D' },
    { id: 'explosion', label: 'Boom FX', category: 'Sci-Fi', color: '#ea580c', hotkey: 'F' },
    { id: 'siren', label: 'Pulse Siren', category: 'Alert', color: '#ef4444' },
    { id: 'buzzer', label: 'Wrong Buzzer', category: 'Alert', color: '#be123c' },
    { id: 'radar', label: 'Radar Ping', category: 'Alert', color: '#14b8a6' },
    { id: 'alert', label: 'Ping Alert', category: 'Utility', color: '#06b6d4' },
    { id: 'bell', label: 'Jingle Bell', category: 'Holiday', color: '#f59e0b' },
    { id: 'whoosh', label: 'Sleigh Whoosh', category: 'Holiday', color: '#38bdf8' },
];
export function parseMusicEmbedUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) {
        return { ok: false, error: 'Paste a Spotify or YouTube / YouTube Music link.' };
    }
    let candidate = trimmed;
    if (/<iframe\b/i.test(trimmed)) {
        const match = trimmed.match(/\bsrc\s*=\s*"([^"]*)"/i) ||
            trimmed.match(/\bsrc\s*=\s*'([^']*)'/i) ||
            trimmed.match(/\bsrc\s*=\s*([^\s>]+)/i);
        if (!match?.[1]) {
            return { ok: false, error: 'Could not find a src="..." URL in that iframe snippet.' };
        }
        candidate = match[1];
    }
    let parsed;
    try {
        parsed = new URL(candidate);
    }
    catch {
        return { ok: false, error: 'Enter a valid https:// Spotify or YouTube Music link.' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { ok: false, error: 'Only https:// or http:// links are allowed.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'open.spotify.com') {
        const parts = parsed.pathname.split('/').filter(Boolean);
        const cleaned = parts[0] === 'embed' ? parts.slice(1) : parts;
        const type = cleaned[0];
        const id = cleaned[1];
        const validTypes = ['track', 'album', 'playlist', 'episode', 'show', 'artist'];
        if (!type || !id || !validTypes.includes(type) || !/^[a-zA-Z0-9]+$/.test(id)) {
            return {
                ok: false,
                error: 'Paste a Spotify track, album, playlist, or artist URL (open.spotify.com/...).',
            };
        }
        return {
            ok: true,
            source: 'spotify',
            embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
            openUrl: `https://open.spotify.com/${type}/${id}`,
        };
    }
    if (host === 'music.youtube.com' ||
        host === 'www.youtube.com' ||
        host === 'youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'www.youtube-nocookie.com' ||
        host === 'youtu.be') {
        const listId = parsed.searchParams.get('list');
        let videoId = parsed.searchParams.get('v') || '';
        if (!videoId && host === 'youtu.be') {
            videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
        }
        if (!videoId && parsed.pathname.startsWith('/embed/')) {
            const seg = parsed.pathname.slice('/embed/'.length).split('/')[0] || '';
            if (seg && seg !== 'videoseries')
                videoId = seg;
        }
        const safeId = /^[a-zA-Z0-9_-]{6,64}$/;
        if (videoId && safeId.test(videoId)) {
            return {
                ok: true,
                source: 'youtube',
                embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
                openUrl: `https://music.youtube.com/watch?v=${videoId}`,
            };
        }
        if (listId && safeId.test(listId)) {
            return {
                ok: true,
                source: 'youtube',
                embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}`,
                openUrl: `https://music.youtube.com/playlist?list=${listId}`,
            };
        }
        return {
            ok: false,
            error: 'Paste a YouTube or YouTube Music song/playlist URL containing a video or list ID.',
        };
    }
    return {
        ok: false,
        error: 'Use an official open.spotify.com, music.youtube.com, youtube.com, or youtu.be link.',
    };
}
export const ONE_HOUR_MS = 60 * 60 * 1000;
export const TWELVE_HOURS_MS = 12 * ONE_HOUR_MS;
export function isMaintenanceActive(maintenance, nowMs = Date.now()) {
    if (!maintenance || !maintenance.active || !maintenance.until) {
        return { active: false, remainingMs: 0 };
    }
    const endMs = Date.parse(maintenance.until);
    if (Number.isNaN(endMs) || endMs <= nowMs) {
        return { active: false, remainingMs: 0 };
    }
    return { active: true, remainingMs: endMs - nowMs };
}
export function isBanActive(banned, bannedUntil, nowMs = Date.now()) {
    if (banned) {
        return { active: true, permanent: true, remainingMs: Infinity };
    }
    if (bannedUntil) {
        const endMs = Date.parse(bannedUntil);
        if (!Number.isNaN(endMs) && endMs > nowMs) {
            return { active: true, permanent: false, remainingMs: endMs - nowMs };
        }
    }
    return { active: false, permanent: false, remainingMs: 0 };
}
export function isMuteActive(muted, mutedUntil, nowMs = Date.now()) {
    if (!muted) {
        return { active: false, permanent: false, remainingMs: 0 };
    }
    if (mutedUntil) {
        const endMs = Date.parse(mutedUntil);
        if (!Number.isNaN(endMs)) {
            if (endMs > nowMs) {
                return { active: true, permanent: false, remainingMs: endMs - nowMs };
            }
            return { active: false, permanent: false, remainingMs: 0 };
        }
    }
    return { active: true, permanent: true, remainingMs: Infinity };
}
export function formatRemainingDuration(ms) {
    if (!Number.isFinite(ms))
        return 'Permanent';
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
        return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
export function canAssignRole(actorRole, targetRole, nextRole) {
    if (targetRole === 'owner')
        return false;
    if (actorRole === 'owner')
        return true;
    if (actorRole === 'admin') {
        if (targetRole === 'admin' || nextRole === 'admin')
            return false;
        return true;
    }
    return false;
}
