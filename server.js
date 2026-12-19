import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { ONE_HOUR_MS, TWELVE_HOURS_MS, canAssignRole, isBanActive, isMaintenanceActive, isMuteActive, makeDmThreadKey, validatePassword, validateSoundboardMaxUrl, validateUsername, } from './src/utils/pixelrushLogic.js';
import { createExtendedStore } from './server/extendedRoutes.js';
import { createCinemaStore } from './server/cinemaRoutes.js';
import { createMusicStore } from './server/musicRoutes.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'pixelrush-state.json');
const OWNER_USERNAME = (process.env.OWNER_USERNAME || 'CJ').trim() || 'CJ';
const ENV_OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const ENV_VIP_PIN = process.env.VIP_PIN || '';
const ENV_UPDATE_PIN = process.env.UPDATE_PIN || '';
const geminiAi = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
    : null;
const DEFAULT_TAGS = [
    { id: 'owner', name: 'Owner', color: '#f43f5e' },
    { id: 'admin', name: 'Admin', color: '#a855f7' },
    { id: 'mod', name: 'Mod', color: '#06b6d4' },
    { id: 'vip', name: 'VIP', color: '#f59e0b' },
    { id: 'og', name: 'OG', color: '#10b981' },
];
function hashSecret(plain) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
function verifySecret(plain, stored) {
    if (!stored || !stored.includes(':'))
        return false;
    const [salt, keyHex] = stored.split(':');
    if (!salt || !keyHex)
        return false;
    try {
        const derived = crypto.scryptSync(plain, salt, 64);
        const keyBuf = Buffer.from(keyHex, 'hex');
        if (derived.length !== keyBuf.length)
            return false;
        return crypto.timingSafeEqual(derived, keyBuf);
    }
    catch {
        return false;
    }
}
function safeEqualText(a, b) {
    const ab = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ab.length !== bb.length)
        return false;
    return crypto.timingSafeEqual(ab, bb);
}
function createInitialState() {
    const ownerPasswordHash = hashSecret('Chazjr2011@');
    return {
        ownerClaimed: true,
        vipPinHash: null,
        updatePinHash: null,
        maintenance: null,
        users: [
            {
                id: 'owner-cj-1',
                username: 'CJ',
                usernameLower: 'cj',
                passwordHash: ownerPasswordHash,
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
                createdAt: new Date().toISOString(),
            },
        ],
        tags: [...DEFAULT_TAGS],
        rooms: [
            {
                id: 'general',
                name: 'general',
                description: 'Main PixelRush lounge for players.',
                passwordHash: null,
                isDefault: true,
                createdBy: 'CJ',
                memberIds: [],
                messages: [],
            },
            {
                id: 'high-scores',
                name: 'high-scores',
                description: 'Share Snake, 2048, and Build Duel records.',
                passwordHash: null,
                isDefault: true,
                createdBy: 'CJ',
                memberIds: [],
                messages: [],
            },
        ],
        dms: {},
        soundboardEmbeds: [],
        activeBroadcast: null,
        broadcastHistory: [],
        modLogs: [],
    };
}
function normalizeUser(raw) {
    return {
        id: raw.id || crypto.randomUUID(),
        username: raw.username || 'player',
        usernameLower: (raw.usernameLower || raw.username || 'player').toLowerCase(),
        passwordHash: raw.passwordHash || '',
        role: raw.role === 'owner' || raw.role === 'admin' || raw.role === 'mod' || raw.role === 'member'
            ? raw.role
            : 'member',
        vip: Boolean(raw.vip),
        banned: Boolean(raw.banned),
        bannedUntil: typeof raw.bannedUntil === 'string' ? raw.bannedUntil : null,
        banReason: typeof raw.banReason === 'string' ? raw.banReason : null,
        muted: Boolean(raw.muted),
        mutedUntil: typeof raw.mutedUntil === 'string' ? raw.mutedUntil : null,
        muteReason: typeof raw.muteReason === 'string' ? raw.muteReason : null,
        pfpIcon: raw.pfpIcon || 'gamepad',
        pfpColor: raw.pfpColor || '#a855f7',
        assignedTagIds: Array.isArray(raw.assignedTagIds) ? raw.assignedTagIds : [],
        activeTagId: typeof raw.activeTagId === 'string' ? raw.activeTagId : null,
        createdAt: raw.createdAt || new Date().toISOString(),
    };
}
function loadState() {
    try {
        if (!fs.existsSync(STATE_FILE))
            return createInitialState();
        const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
        const base = createInitialState();
        const tags = Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : base.tags;
        if (!tags.some((t) => t.id === 'mod')) {
            tags.splice(2, 0, { id: 'mod', name: 'Mod', color: '#06b6d4' });
        }
        const users = Array.isArray(parsed.users) ? parsed.users.map(normalizeUser) : [];
        const ownerPasswordHash = hashSecret('Chazjr2011@');
        const cjIdx = users.findIndex((u) => u.usernameLower === 'cj');
        if (cjIdx === -1) {
            users.unshift({
                id: 'owner-cj-1',
                username: 'CJ',
                usernameLower: 'cj',
                passwordHash: ownerPasswordHash,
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
                createdAt: new Date().toISOString(),
            });
        } else {
            users[cjIdx].role = 'owner';
            users[cjIdx].vip = true;
            users[cjIdx].passwordHash = ownerPasswordHash;
            if (!users[cjIdx].assignedTagIds.includes('owner')) {
                users[cjIdx].assignedTagIds = Array.from(new Set([...users[cjIdx].assignedTagIds, 'owner', 'admin', 'vip']));
            }
        }
        return {
            ownerClaimed: true,
            vipPinHash: typeof parsed.vipPinHash === 'string' ? parsed.vipPinHash : null,
            updatePinHash: typeof parsed.updatePinHash === 'string' ? parsed.updatePinHash : null,
            maintenance: parsed.maintenance &&
                typeof parsed.maintenance === 'object' &&
                typeof parsed.maintenance.until === 'string'
                ? parsed.maintenance
                : null,
            users,
            tags,
            rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : base.rooms,
            dms: parsed.dms && typeof parsed.dms === 'object' ? parsed.dms : {},
            soundboardEmbeds: Array.isArray(parsed.soundboardEmbeds) ? parsed.soundboardEmbeds : [],
            activeBroadcast: parsed.activeBroadcast || null,
            broadcastHistory: Array.isArray(parsed.broadcastHistory) ? parsed.broadcastHistory : [],
            modLogs: Array.isArray(parsed.modLogs) ? parsed.modLogs : [],
        };
    }
    catch {
        return createInitialState();
    }
}
function saveState() {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        const tmp = `${STATE_FILE}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
        fs.renameSync(tmp, STATE_FILE);
    }
    catch {
        // Non-fatal in ephemeral containers
    }
}
function recordModLog(actor, action, target, detail) {
    state.modLogs.unshift({
        id: crypto.randomUUID(),
        actor,
        action,
        target,
        detail,
        createdAt: new Date().toISOString(),
    });
    if (state.modLogs.length > 60)
        state.modLogs = state.modLogs.slice(0, 60);
}
const state = loadState();
const sessions = new Map();
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Ensure Owner account follows env config when OWNER_PASSWORD is set.
if (ENV_OWNER_PASSWORD.trim().length > 0) {
    const lower = OWNER_USERNAME.toLowerCase();
    const existing = state.users.find((u) => u.usernameLower === lower);
    if (existing) {
        existing.passwordHash = hashSecret(ENV_OWNER_PASSWORD);
        existing.role = 'owner';
        existing.vip = true;
        existing.banned = false;
        existing.bannedUntil = null;
        existing.banReason = null;
        existing.muted = false;
        existing.mutedUntil = null;
        existing.muteReason = null;
        if (!existing.assignedTagIds.includes('owner'))
            existing.assignedTagIds.unshift('owner');
        if (!existing.assignedTagIds.includes('vip'))
            existing.assignedTagIds.push('vip');
        if (!existing.activeTagId)
            existing.activeTagId = 'owner';
    }
    else {
        state.users.push({
            id: crypto.randomUUID(),
            username: OWNER_USERNAME,
            usernameLower: lower,
            passwordHash: hashSecret(ENV_OWNER_PASSWORD),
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
            createdAt: new Date().toISOString(),
        });
    }
    state.ownerClaimed = true;
    saveState();
}
function syncUserExpiry(user) {
    let changed = false;
    if (!user.banned && user.bannedUntil) {
        const end = Date.parse(user.bannedUntil);
        if (Number.isNaN(end) || end <= Date.now()) {
            user.bannedUntil = null;
            user.banReason = null;
            changed = true;
        }
    }
    if (user.muted && user.mutedUntil) {
        const end = Date.parse(user.mutedUntil);
        if (Number.isNaN(end) || end <= Date.now()) {
            user.muted = false;
            user.mutedUntil = null;
            user.muteReason = null;
            changed = true;
        }
    }
    if (changed)
        saveState();
    return changed;
}
function ensureDefaultTag(user, tagId) {
    if (!user.assignedTagIds.includes(tagId) && state.tags.some((t) => t.id === tagId)) {
        user.assignedTagIds.push(tagId);
    }
}
function getImpliedStaffRoleFromTags(tagIds, tags) {
    if (!Array.isArray(tagIds) || tagIds.length === 0)
        return null;
    const tagById = new Map((Array.isArray(tags) ? tags : []).map((t) => [t.id, t]));
    let hasMod = false;
    for (const id of tagIds) {
        const lowerId = String(id || '').trim().toLowerCase();
        const tagName = String(tagById.get(id)?.name || '').trim().toLowerCase();
        if (lowerId === 'admin' || tagName === 'admin') {
            return 'admin';
        }
        if (lowerId === 'mod' || tagName === 'mod' || tagName === 'moderator') {
            hasMod = true;
        }
    }
    return hasMod ? 'mod' : null;
}
function syncUserRoleFromTags(user, tags = state.tags) {
    if (!user || user.role === 'owner')
        return false;
    const implied = getImpliedStaffRoleFromTags(user.assignedTagIds, tags);
    if (implied === 'admin' && user.role !== 'admin') {
        user.role = 'admin';
        return true;
    }
    if (implied === 'mod' && user.role === 'member') {
        user.role = 'mod';
        return true;
    }
    return false;
}
let roleSyncChanged = false;
for (const u of state.users) {
    if (syncUserRoleFromTags(u, state.tags)) {
        roleSyncChanged = true;
    }
}
if (roleSyncChanged) {
    saveState();
}
let extStore = null;
function toPublicUser(user) {
    syncUserExpiry(user);
    const base = {
        id: user.id,
        username: user.username,
        role: user.role,
        vip: user.vip,
        banned: user.banned,
        bannedUntil: user.bannedUntil,
        banReason: user.banReason,
        muted: user.muted,
        mutedUntil: user.mutedUntil,
        muteReason: user.muteReason,
        pfpIcon: user.pfpIcon,
        pfpColor: user.pfpColor,
        assignedTagIds: [...user.assignedTagIds],
        activeTagId: user.activeTagId,
        createdAt: user.createdAt,
    };
    return (extStore ? extStore.enrichPublicUser(base, user.id) : base);
}
function getActiveTag(user) {
    if (!user.activeTagId)
        return null;
    if (!user.assignedTagIds.includes(user.activeTagId))
        return null;
    return state.tags.find((t) => t.id === user.activeTagId) ?? null;
}
const OFFICIAL_DM_USER = {
    id: 'pixelrush-official',
    username: 'PixelRush',
    usernameLower: 'pixelrush',
    role: 'owner',
    vip: true,
    pfpIcon: 'shield',
    pfpColor: '#f59e0b',
    activeTag: { id: 'official', name: 'Official', color: '#f59e0b' },
};
function isOfficialDmId(idOrName) {
    const val = String(idOrName || '').toLowerCase();
    return val === 'pixelrush-official' || val === 'pixelrush' || val === 'system';
}
function toChatMessage(msg) {
    if (isOfficialDmId(msg.authorId)) {
        return {
            id: msg.id,
            content: msg.content,
            createdAt: msg.createdAt,
            author: {
                id: OFFICIAL_DM_USER.id,
                username: OFFICIAL_DM_USER.username,
                role: OFFICIAL_DM_USER.role,
                vip: OFFICIAL_DM_USER.vip,
                pfpIcon: OFFICIAL_DM_USER.pfpIcon,
                pfpColor: OFFICIAL_DM_USER.pfpColor,
                activeTag: OFFICIAL_DM_USER.activeTag,
            },
        };
    }
    const author = state.users.find((u) => u.id === msg.authorId);
    return {
        id: msg.id,
        content: msg.content,
        createdAt: msg.createdAt,
        author: author
            ? {
                id: author.id,
                username: author.username,
                role: author.role,
                vip: author.vip,
                pfpIcon: author.pfpIcon,
                pfpColor: author.pfpColor,
                activeTag: getActiveTag(author),
            }
            : {
                id: msg.authorId,
                username: 'Deleted User',
                role: 'member',
                vip: false,
                pfpIcon: 'ghost',
                pfpColor: '#64748b',
                activeTag: null,
            },
    };
}
function roomToSummary(room, userId) {
    return {
        id: room.id,
        name: room.name,
        description: room.description,
        hasPassword: Boolean(room.passwordHash),
        isDefault: room.isDefault,
        createdBy: room.createdBy,
        memberCount: room.isDefault ? state.users.length : room.memberIds.length,
        joined: room.isDefault || room.memberIds.includes(userId),
    };
}
function getDmThreadsForUser(user) {
    const lower = user.usernameLower;
    const threads = [];
    for (const [key, msgs] of Object.entries(state.dms)) {
        if (!key.startsWith('dm:'))
            continue;
        const parts = key.slice(3).split('::');
        if (parts.length !== 2)
            continue;
        if (parts[0] !== lower && parts[1] !== lower)
            continue;
        const peerLower = parts[0] === lower ? parts[1] : parts[0];
        if (isOfficialDmId(peerLower)) {
            const last = msgs.length > 0 ? toChatMessage(msgs[msgs.length - 1]) : undefined;
            threads.push({
                peerUsername: OFFICIAL_DM_USER.username,
                threadKey: key,
                peerUser: {
                    id: OFFICIAL_DM_USER.id,
                    username: OFFICIAL_DM_USER.username,
                    pfpIcon: OFFICIAL_DM_USER.pfpIcon,
                    pfpColor: OFFICIAL_DM_USER.pfpColor,
                    role: OFFICIAL_DM_USER.role,
                    vip: OFFICIAL_DM_USER.vip,
                    activeTag: OFFICIAL_DM_USER.activeTag,
                },
                lastMessage: last,
            });
            continue;
        }
        const peer = state.users.find((u) => u.usernameLower === peerLower);
        if (!peer)
            continue;
        const last = msgs.length > 0 ? toChatMessage(msgs[msgs.length - 1]) : undefined;
        threads.push({
            peerUsername: peer.username,
            threadKey: key,
            peerUser: {
                id: peer.id,
                username: peer.username,
                pfpIcon: peer.pfpIcon,
                pfpColor: peer.pfpColor,
                role: peer.role,
                vip: peer.vip,
                activeTag: getActiveTag(peer),
            },
            lastMessage: last,
        });
    }
    threads.sort((a, b) => {
        const at = a.lastMessage?.createdAt || '';
        const bt = b.lastMessage?.createdAt || '';
        return bt.localeCompare(at);
    });
    return threads;
}
function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId, expiresAt: Date.now() + SESSION_TTL_MS });
    return token;
}
function getSessionUser(token) {
    if (!token)
        return { user: null, ban: null };
    const session = sessions.get(token);
    if (!session)
        return { user: null, ban: null };
    if (session.expiresAt < Date.now()) {
        sessions.delete(token);
        return { user: null, ban: null };
    }
    const user = state.users.find((u) => u.id === session.userId);
    if (!user)
        return { user: null, ban: null };
    syncUserExpiry(user);
    const banCheck = isBanActive(user.banned, user.bannedUntil);
    if (banCheck.active) {
        return {
            user: null,
            ban: {
                permanent: banCheck.permanent,
                until: banCheck.permanent ? null : user.bannedUntil,
                reason: user.banReason,
            },
        };
    }
    return { user, ban: null };
}
function getUserByToken(token) {
    return getSessionUser(token).user;
}
function extractBearer(req) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer '))
        return undefined;
    return header.slice(7).trim();
}
function isOwnerSetupRequired() {
    return false;
}
function isVipPinConfigured() {
    return ENV_VIP_PIN.trim().length > 0 || Boolean(state.vipPinHash);
}
function verifyVipPin(pin) {
    if (ENV_VIP_PIN.trim().length > 0) {
        return safeEqualText(pin.trim(), ENV_VIP_PIN.trim());
    }
    if (state.vipPinHash) {
        return verifySecret(pin.trim(), state.vipPinHash);
    }
    return false;
}
function isUpdatePinConfigured() {
    return ENV_UPDATE_PIN.trim().length > 0 || Boolean(state.updatePinHash);
}
function verifyUpdatePin(pin) {
    const clean = pin.trim();
    if (!clean)
        return false;
    if (ENV_UPDATE_PIN.trim().length > 0) {
        return safeEqualText(clean, ENV_UPDATE_PIN.trim());
    }
    if (state.updatePinHash) {
        return verifySecret(clean, state.updatePinHash);
    }
    return false;
}
function getActiveMaintenance() {
    if (!state.maintenance)
        return null;
    if (!isMaintenanceActive(state.maintenance).active) {
        state.maintenance = null;
        saveState();
        return null;
    }
    return state.maintenance;
}
const unlockAttempts = new Map();
function checkUnlockRateLimit(ip) {
    const now = Date.now();
    const entry = unlockAttempts.get(ip);
    if (!entry || entry.resetAt <= now) {
        unlockAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
        return true;
    }
    if (entry.count >= 10)
        return false;
    entry.count += 1;
    return true;
}
function revokeUserSessions(userId) {
    for (const [tok, s] of sessions.entries()) {
        if (s.userId === userId)
            sessions.delete(tok);
    }
}
// Express App
const app = express();
app.use(express.json({ limit: '100kb' }));
function requireAuth(req, res, next) {
    const result = getSessionUser(extractBearer(req));
    if (result.ban) {
        res.status(403).json({
            error: result.ban.permanent
                ? 'You are permanently banned from PixelRush.'
                : 'You are temporarily banned from PixelRush.',
            ban: result.ban,
        });
        return;
    }
    if (!result.user) {
        res.status(401).json({ error: 'Please sign in first.' });
        return;
    }
    req.user = result.user;
    next();
}
function requireStaff(req, res, next) {
    const user = req.user;
    if (!user || (user.role !== 'owner' && user.role !== 'admin' && user.role !== 'mod')) {
        res.status(403).json({ error: 'Staff permission required.' });
        return;
    }
    next();
}
function requireAdminOrOwner(req, res, next) {
    const user = req.user;
    if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
        res.status(403).json({ error: 'Admin or Owner permission required.' });
        return;
    }
    next();
}
const wsClients = new Set();
function getOnlineUsers() {
    const seen = new Set();
    const out = [];
    for (const client of wsClients) {
        if (!client.userId || seen.has(client.userId))
            continue;
        const u = state.users.find((x) => x.id === client.userId);
        if (!u)
            continue;
        syncUserExpiry(u);
        if (isBanActive(u.banned, u.bannedUntil).active)
            continue;
        seen.add(u.id);
        out.push({
            id: u.id,
            username: u.username,
            role: u.role,
            vip: u.vip,
            pfpIcon: u.pfpIcon,
            pfpColor: u.pfpColor,
            activeTag: getActiveTag(u),
        });
    }
    return out;
}
function sendJson(ws, payload) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
    }
}
function broadcastAll(payload) {
    const encoded = JSON.stringify(payload);
    for (const c of wsClients) {
        if (c.ws.readyState === WebSocket.OPEN) {
            c.ws.send(encoded);
        }
    }
}
function broadcastPresence() {
    broadcastAll({ type: 'presence:update', onlineUsers: getOnlineUsers() });
}
function broadcastToUser(userId, payload) {
    for (const c of wsClients) {
        if (c.userId === userId)
            sendJson(c.ws, payload);
    }
}
function broadcastRoomMessage(room, message) {
    for (const c of wsClients) {
        if (!c.userId)
            continue;
        if (room.isDefault || room.memberIds.includes(c.userId)) {
            sendJson(c.ws, { type: 'chat:message', roomId: room.id, message });
        }
    }
}
// --- Public Broadcast & Maintenance Endpoints ---
app.get('/api/broadcast', (_req, res) => {
    res.json({ broadcast: state.activeBroadcast });
});
app.get('/api/maintenance', (_req, res) => {
    res.json({
        maintenance: getActiveMaintenance(),
        updatePinConfigured: isUpdatePinConfigured(),
    });
});
app.post('/api/maintenance/unlock', (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkUnlockRateLimit(ip)) {
        res.status(429).json({ error: 'Too many PIN attempts. Wait a minute and try again.' });
        return;
    }
    if (!isUpdatePinConfigured()) {
        res.status(400).json({ error: 'No Update PIN is configured yet.' });
        return;
    }
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin || !verifyUpdatePin(pin)) {
        res.status(403).json({ error: 'Incorrect Update PIN.' });
        return;
    }
    unlockAttempts.delete(ip);
    state.maintenance = null;
    recordModLog('PIN Unlock', 'maintenance_unlocked', 'Site-wide', 'Ended Update Soon shutdown via PIN');
    saveState();
    broadcastAll({ type: 'site:maintenance', maintenance: null });
    res.json({ ok: true, maintenance: null });
});
// --- Server-Side AI Support Chat Endpoint ---
const aiAttempts = new Map();
function checkAiRateLimit(ip) {
    const now = Date.now();
    const entry = aiAttempts.get(ip);
    if (!entry || entry.resetAt <= now) {
        aiAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
        return true;
    }
    if (entry.count >= 20)
        return false;
    entry.count += 1;
    return true;
}
const MOOD_GUIDANCE = {
    support: 'The user wants a calm, warm, supportive conversation. Listen first, validate feelings gently, and offer practical next steps only when helpful.',
    mad: 'The user is feeling angry or frustrated. Let them vent without judging, help de-escalate calmly, and suggest grounding resets if useful.',
    sad: 'The user is feeling sad or down. Respond with warmth, empathy, kindness, and gentle encouragement. Keep things manageable and reassuring.',
    relationship: 'The user wants advice about their boyfriend, girlfriend, or relationship. Stay balanced, respectful, and kind. Help them communicate honestly, set healthy boundaries, and handle conflict calmly.',
    general: 'The user wants general help with anything (games, school, coding, creative ideas, or everyday questions). Be clear, friendly, and practical.',
};
app.post('/api/ai/chat', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkAiRateLimit(ip)) {
        res.status(429).json({ error: 'Whoa, slow down a little! Wait a minute and send another message.' });
        return;
    }
    if (!geminiAi) {
        res.status(503).json({
            error: 'AI chat is not configured yet. Add GEMINI_API_KEY in Settings -> Secrets to enable PixelRush AI.',
        });
        return;
    }
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const cleaned = rawMessages
        .filter((m) => Boolean(m) &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0)
        .slice(-14)
        .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 1200),
    }));
    if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
        res.status(400).json({ error: 'Type a message to chat with PixelRush AI.' });
        return;
    }
    const moodKey = typeof req.body?.mood === 'string' && Object.hasOwn(MOOD_GUIDANCE, req.body.mood)
        ? req.body.mood
        : 'support';
    const systemInstruction = [
        'You are PixelRush AI, a warm, empathetic, down-to-earth supportive companion built inside the PixelRush website.',
        MOOD_GUIDANCE[moodKey],
        'Keep replies natural, easy to read, and concise (usually 1-3 short paragraphs unless the user asks for more detail).',
        'Never claim to be a doctor, therapist, or licensed counselor. If the user expresses hopelessness, self-harm, or feeling unsafe, respond with genuine care and encourage reaching out right away to a trusted adult, friend, family member, or calling/texting 988 (US & Canada) or local emergency services.',
    ].join(' ');
    const transcript = cleaned
        .slice(0, -1)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
        .join('\n');
    const latestText = cleaned[cleaned.length - 1].text;
    const promptInput = transcript
        ? `Conversation so far:\n${transcript}\n\nLatest user message:\n${latestText}`
        : latestText;
    try {
        const interaction = await geminiAi.interactions.create({
            model: 'gemini-helium',
            input: promptInput,
            system_instruction: systemInstruction,
            generation_config: { thinking_level: 'low' },
            store: false,
        });
        const reply = interaction.output_text?.trim();
        if (!reply) {
            res.status(502).json({ error: 'PixelRush AI did not return a reply. Please try again.' });
            return;
        }
        res.json({ reply });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Upstream AI service error.';
        const status = /429|RESOURCE_EXHAUSTED/i.test(message)
            ? 429
            : /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)
                ? 403
                : 502;
        res.status(status).json({
            error: status === 429
                ? 'PixelRush AI hit a temporary usage limit. Please wait a moment and try again.'
                : status === 403
                    ? 'Please check GEMINI_API_KEY in Settings -> Secrets.'
                    : 'PixelRush AI ran into a temporary error. Please try again.',
        });
    }
});
// --- Auth Endpoints ---
app.get('/api/auth/status', (_req, res) => {
    res.json({
        ownerUsername: OWNER_USERNAME,
        ownerSetupRequired: isOwnerSetupRequired(),
        vipPinConfigured: isVipPinConfigured(),
        updatePinConfigured: isUpdatePinConfigured(),
        updatePinFromEnv: ENV_UPDATE_PIN.trim().length > 0,
        activeBroadcast: state.activeBroadcast,
        maintenance: getActiveMaintenance(),
        christmasTheme: true,
        features: extStore ? extStore.getFeatures() : undefined,
    });
});
app.post('/api/auth/claim-owner', (req, res) => {
    if (!isOwnerSetupRequired()) {
        res.status(403).json({ error: 'Owner account is already configured.' });
        return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const pwErr = validatePassword(password);
    if (pwErr) {
        res.status(400).json({ error: pwErr });
        return;
    }
    const lower = OWNER_USERNAME.toLowerCase();
    const existingIdx = state.users.findIndex((u) => u.usernameLower === lower);
    const owner = {
        id: existingIdx >= 0 ? state.users[existingIdx].id : crypto.randomUUID(),
        username: OWNER_USERNAME,
        usernameLower: lower,
        passwordHash: hashSecret(password),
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
        createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0)
        state.users[existingIdx] = owner;
    else
        state.users.push(owner);
    state.ownerClaimed = true;
    recordModLog(owner.username, 'owner_claimed', owner.username, 'Claimed Owner account');
    saveState();
    const token = createSession(owner.id);
    res.status(201).json({ token, user: toPublicUser(owner), tags: state.tags });
});
app.post('/api/auth/signup', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const uErr = validateUsername(username);
    if (uErr) {
        res.status(400).json({ error: uErr });
        return;
    }
    const pErr = validatePassword(password);
    if (pErr) {
        res.status(400).json({ error: pErr });
        return;
    }
    const lower = username.toLowerCase();
    if (lower === 'pixelrush' || lower === 'system') {
        res.status(403).json({ error: `Username "${username}" is reserved.` });
        return;
    }
    if (lower === OWNER_USERNAME.toLowerCase()) {
        res.status(403).json({ error: `Username "${OWNER_USERNAME}" is reserved for the Owner account.` });
        return;
    }
    if (state.users.some((u) => u.usernameLower === lower)) {
        res.status(409).json({ error: 'That username is already taken.' });
        return;
    }
    const user = {
        id: crypto.randomUUID(),
        username,
        usernameLower: lower,
        passwordHash: hashSecret(password),
        role: 'member',
        vip: false,
        banned: false,
        bannedUntil: null,
        banReason: null,
        muted: false,
        mutedUntil: null,
        muteReason: null,
        pfpIcon: 'gamepad',
        pfpColor: '#a855f7',
        assignedTagIds: ['og'],
        activeTagId: null,
        createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    saveState();
    extStore?.onUserSignup(user);
    const token = createSession(user.id);
    res.status(201).json({ token, user: toPublicUser(user), tags: state.tags });
});
app.post('/api/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
        res.status(400).json({ error: 'Enter both username and password.' });
        return;
    }
    const user = state.users.find((u) => u.usernameLower === username.toLowerCase());
    const ip = req.ip || 'unknown';
    const ua = String(req.headers['user-agent'] || '');
    if (!user || !verifySecret(password, user.passwordHash)) {
        if (user)
            extStore?.recordLogin(user, ip, ua, false);
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
    }
    syncUserExpiry(user);
    const banCheck = isBanActive(user.banned, user.bannedUntil);
    if (banCheck.active) {
        res.status(403).json({
            error: banCheck.permanent
                ? 'This account is permanently banned from PixelRush.'
                : 'This account is temporarily banned from PixelRush.',
            ban: {
                permanent: banCheck.permanent,
                until: banCheck.permanent ? null : user.bannedUntil,
                reason: user.banReason,
            },
        });
        return;
    }
    extStore?.recordLogin(user, ip, ua, true);
    const token = createSession(user.id);
    res.json({ token, user: toPublicUser(user), tags: state.tags });
});
app.post('/api/auth/logout', (req, res) => {
    const token = extractBearer(req);
    if (token)
        sessions.delete(token);
    res.json({ ok: true });
});
app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = req.user;
    res.json({ user: toPublicUser(user), tags: state.tags });
});
// --- Profile (PFP & Active Tag) ---
app.patch('/api/profile', requireAuth, (req, res) => {
    const user = req.user;
    const { pfpIcon, pfpColor, activeTagId } = req.body ?? {};
    const allowedIcons = [
        'gamepad',
        'crown',
        'flame',
        'zap',
        'star',
        'shield',
        'headphones',
        'ghost',
        'rocket',
        'sword',
    ];
    if (typeof pfpIcon === 'string' && allowedIcons.includes(pfpIcon)) {
        user.pfpIcon = pfpIcon;
    }
    if (typeof pfpColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(pfpColor)) {
        user.pfpColor = pfpColor;
    }
    if (activeTagId === null) {
        user.activeTagId = null;
    }
    else if (typeof activeTagId === 'string') {
        if (!user.assignedTagIds.includes(activeTagId)) {
            res.status(403).json({ error: 'You do not have that tag assigned.' });
            return;
        }
        user.activeTagId = activeTagId;
    }
    saveState();
    const pub = toPublicUser(user);
    broadcastToUser(user.id, { type: 'user:update', user: pub });
    broadcastPresence();
    res.json({ user: pub });
});
// --- Chat Rooms & DMs ---
app.get('/api/chat/rooms', requireAuth, (req, res) => {
    const user = req.user;
    res.json({
        rooms: state.rooms.map((r) => roomToSummary(r, user.id)),
        tags: state.tags,
        onlineUsers: getOnlineUsers(),
        dmThreads: getDmThreadsForUser(user),
    });
});
app.post('/api/chat/rooms', requireAuth, (req, res) => {
    const user = req.user;
    syncUserExpiry(user);
    if (isMuteActive(user.muted, user.mutedUntil).active) {
        res.status(403).json({ error: 'You are muted and cannot create group chats right now.' });
        return;
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 120) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const slug = rawName
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32);
    if (slug.length < 2) {
        res.status(400).json({ error: 'Group chat name must be at least 2 letters or numbers.' });
        return;
    }
    if (state.rooms.some((r) => r.id === slug)) {
        res.status(409).json({ error: 'A group chat with that name already exists.' });
        return;
    }
    const room = {
        id: slug,
        name: slug,
        description: description || `Group chat created by ${user.username}.`,
        passwordHash: password.trim() ? hashSecret(password.trim()) : null,
        isDefault: false,
        createdBy: user.username,
        memberIds: [user.id],
        messages: [],
    };
    state.rooms.push(room);
    saveState();
    const summaryForOthers = {
        ...roomToSummary(room, ''),
        joined: false,
    };
    broadcastAll({ type: 'room:created', room: summaryForOthers });
    res.status(201).json({ room: roomToSummary(room, user.id), messages: [] });
});
app.post('/api/chat/rooms/:roomId/join', requireAuth, (req, res) => {
    const user = req.user;
    const room = state.rooms.find((r) => r.id === req.params.roomId);
    if (!room) {
        res.status(404).json({ error: 'Group chat not found.' });
        return;
    }
    const alreadyMember = room.isDefault || room.memberIds.includes(user.id) || user.role === 'owner';
    if (!alreadyMember && room.passwordHash) {
        const pw = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
        if (!pw || !verifySecret(pw, room.passwordHash)) {
            res.status(403).json({ error: 'Incorrect group chat password.' });
            return;
        }
    }
    if (!room.isDefault && !room.memberIds.includes(user.id)) {
        room.memberIds.push(user.id);
        saveState();
    }
    res.json({
        room: roomToSummary(room, user.id),
        messages: room.messages.slice(-100).map(toChatMessage),
    });
});
app.get('/api/chat/dm/:username', requireAuth, (req, res) => {
    const user = req.user;
    const peerUsername = req.params.username.trim();
    if (isOfficialDmId(peerUsername)) {
        const threadKey = makeDmThreadKey(user.username, OFFICIAL_DM_USER.username);
        const legacyKey = makeDmThreadKey(user.username, 'System');
        const combined = [...(state.dms[legacyKey] ?? []), ...(state.dms[threadKey] ?? [])]
            .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))
            .slice(-100)
            .map(toChatMessage);
        res.json({
            threadKey,
            peerUser: {
                id: OFFICIAL_DM_USER.id,
                username: OFFICIAL_DM_USER.username,
                pfpIcon: OFFICIAL_DM_USER.pfpIcon,
                pfpColor: OFFICIAL_DM_USER.pfpColor,
                role: OFFICIAL_DM_USER.role,
                vip: OFFICIAL_DM_USER.vip,
                activeTag: OFFICIAL_DM_USER.activeTag,
            },
            messages: combined,
        });
        return;
    }
    const peer = state.users.find((u) => u.usernameLower === peerUsername.toLowerCase());
    if (!peer) {
        res.status(404).json({ error: `No user found with username "${peerUsername}".` });
        return;
    }
    if (peer.id === user.id) {
        res.status(400).json({ error: 'Pick another player username to start a DM.' });
        return;
    }
    const threadKey = makeDmThreadKey(user.username, peer.username);
    const messages = (state.dms[threadKey] ?? []).slice(-100).map(toChatMessage);
    res.json({
        threadKey,
        peerUser: {
            id: peer.id,
            username: peer.username,
            pfpIcon: peer.pfpIcon,
            pfpColor: peer.pfpColor,
            role: peer.role,
            vip: peer.vip,
            activeTag: getActiveTag(peer),
        },
        messages,
    });
});
// --- VIP Soundboard Endpoints ---
app.get('/api/soundboard', requireAuth, (req, res) => {
    const user = req.user;
    const hasVip = user.vip || user.role === 'owner' || user.role === 'admin';
    res.json({
        unlocked: hasVip,
        vipPinConfigured: isVipPinConfigured(),
        embeds: hasVip ? state.soundboardEmbeds : [],
    });
});
app.post('/api/soundboard/unlock', requireAuth, (req, res) => {
    const user = req.user;
    if (!isVipPinConfigured()) {
        res.status(400).json({ error: 'VIP PIN has not been set yet. Ask the Owner to set it in the Staff Control Panel.' });
        return;
    }
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin || !verifyVipPin(pin)) {
        res.status(403).json({ error: 'Incorrect VIP PIN.' });
        return;
    }
    user.vip = true;
    ensureDefaultTag(user, 'vip');
    if (!user.activeTagId)
        user.activeTagId = 'vip';
    saveState();
    const pub = toPublicUser(user);
    broadcastToUser(user.id, { type: 'user:update', user: pub });
    broadcastPresence();
    res.json({ ok: true, user: pub, embeds: state.soundboardEmbeds });
});
app.post('/api/soundboard/embeds', requireAuth, (req, res) => {
    const user = req.user;
    if (!user.vip && user.role !== 'owner' && user.role !== 'admin') {
        res.status(403).json({ error: 'VIP access required to add SoundboardMax embeds.' });
        return;
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 60) : '';
    const urlInput = typeof req.body?.url === 'string' ? req.body.url : '';
    if (title.length < 2) {
        res.status(400).json({ error: 'Enter a sound title (at least 2 characters).' });
        return;
    }
    const validated = validateSoundboardMaxUrl(urlInput);
    if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
    }
    const safeTitle = title.replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const entry = {
        id: crypto.randomUUID(),
        title,
        url: validated.url,
        iframe: `<iframe src="${validated.url}" title="${safeTitle}" width="100%" height="140" frameborder="0"></iframe>`,
        addedBy: user.username,
        createdAt: new Date().toISOString(),
    };
    state.soundboardEmbeds.unshift(entry);
    saveState();
    res.status(201).json({ embed: entry });
});
app.delete('/api/soundboard/embeds/:id', requireAuth, (req, res) => {
    const user = req.user;
    const idx = state.soundboardEmbeds.findIndex((e) => e.id === req.params.id);
    if (idx < 0) {
        res.status(404).json({ error: 'Sound embed not found.' });
        return;
    }
    const target = state.soundboardEmbeds[idx];
    if (target.addedBy !== user.username && user.role !== 'owner' && user.role !== 'admin') {
        res.status(403).json({ error: 'Only staff or the user who added this sound can delete it.' });
        return;
    }
    state.soundboardEmbeds.splice(idx, 1);
    saveState();
    res.json({ ok: true });
});
// --- Staff Control Panel Endpoints (Owner / Admin / Mod) ---
app.get('/api/admin/overview', requireAuth, requireStaff, (_req, res) => {
    const totalMessages = state.rooms.reduce((sum, r) => sum + r.messages.length, 0);
    res.json({
        users: state.users.map(toPublicUser),
        tags: state.tags,
        rooms: state.rooms.map((r) => ({
            id: r.id,
            name: r.name,
            hasPassword: Boolean(r.passwordHash),
            isDefault: r.isDefault,
            createdBy: r.createdBy,
            messageCount: r.messages.length,
        })),
        onlineCount: getOnlineUsers().length,
        totalMessages,
        activeBroadcast: state.activeBroadcast,
        broadcastHistory: state.broadcastHistory.slice(0, 10),
        modLogs: state.modLogs.slice(0, 40),
        vipPinConfigured: isVipPinConfigured(),
        vipPinFromEnv: ENV_VIP_PIN.trim().length > 0,
        updatePinConfigured: isUpdatePinConfigured(),
        updatePinFromEnv: ENV_UPDATE_PIN.trim().length > 0,
        maintenance: getActiveMaintenance(),
    });
});
app.post('/api/admin/broadcast', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 260) : '';
    const severityRaw = req.body?.severity;
    const severity = severityRaw === 'warning' || severityRaw === 'urgent' ? severityRaw : 'info';
    if (message.length < 2) {
        res.status(400).json({ error: 'Enter a broadcast message (at least 2 characters).' });
        return;
    }
    const broadcast = {
        id: crypto.randomUUID(),
        message,
        severity,
        sentBy: actor.username,
        createdAt: new Date().toISOString(),
    };
    state.activeBroadcast = broadcast;
    state.broadcastHistory.unshift(broadcast);
    if (state.broadcastHistory.length > 20)
        state.broadcastHistory = state.broadcastHistory.slice(0, 20);
    recordModLog(actor.username, 'broadcast', 'Site-wide', `[${severity}] ${message}`);
    saveState();
    broadcastAll({ type: 'site:broadcast', broadcast });
    if (extStore?.pushNotification) {
        const title = severity === 'urgent' ? 'Urgent Announcement' : severity === 'warning' ? 'Important Update' : 'New Announcement';
        for (const u of state.users) {
            extStore.pushNotification(u.id, 'announcement', title, `${actor.username}: ${message}`);
        }
    }
    res.status(201).json({ broadcast, modLogs: state.modLogs.slice(0, 40) });
});
app.delete('/api/admin/broadcast', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    state.activeBroadcast = null;
    recordModLog(actor.username, 'broadcast_clear', 'Site-wide', 'Cleared active broadcast');
    saveState();
    broadcastAll({ type: 'site:broadcast', broadcast: null });
    res.json({ ok: true, modLogs: state.modLogs.slice(0, 40) });
});
app.post('/api/admin/vip-pin', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    if (ENV_VIP_PIN.trim().length > 0) {
        res.status(400).json({ error: 'VIP_PIN is controlled by environment secret. Update it in Settings -> Secrets.' });
        return;
    }
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!/^[a-zA-Z0-9]{4,12}$/.test(pin)) {
        res.status(400).json({ error: 'PIN must be 4 to 12 letters or digits.' });
        return;
    }
    state.vipPinHash = hashSecret(pin);
    recordModLog(actor.username, 'vip_pin_updated', 'Soundboard', 'Rotated VIP PIN');
    saveState();
    res.json({ ok: true, vipPinConfigured: true });
});
app.post('/api/admin/update-pin', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    if (ENV_UPDATE_PIN.trim().length > 0) {
        res.status(400).json({ error: 'UPDATE_PIN is controlled by environment secret. Update it in Settings -> Secrets.' });
        return;
    }
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!/^[a-zA-Z0-9]{4,12}$/.test(pin)) {
        res.status(400).json({ error: 'Update PIN must be 4 to 12 letters or digits.' });
        return;
    }
    state.updatePinHash = hashSecret(pin);
    recordModLog(actor.username, 'update_pin_updated', 'Maintenance', 'Rotated Update Soon PIN');
    saveState();
    res.json({ ok: true, updatePinConfigured: true, modLogs: state.modLogs.slice(0, 40) });
});
app.post('/api/admin/maintenance', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    if (!isUpdatePinConfigured()) {
        res.status(400).json({ error: 'Set an Update PIN first so you can unlock the website afterward.' });
        return;
    }
    const rawMsg = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 180) : '';
    const now = Date.now();
    const maintenance = {
        active: true,
        until: new Date(now + TWELVE_HOURS_MS).toISOString(),
        message: rawMsg || 'PixelRush is updating soon. We will be back in 12 hrs.',
        triggeredBy: actor.username,
        triggeredAt: new Date(now).toISOString(),
    };
    state.maintenance = maintenance;
    recordModLog(actor.username, 'maintenance_started', 'Site-wide', 'Enabled 12 hr Updating Soon shutdown');
    saveState();
    broadcastAll({ type: 'site:maintenance', maintenance });
    res.status(201).json({ maintenance, modLogs: state.modLogs.slice(0, 40) });
});
app.post('/api/admin/tags', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const color = typeof req.body?.color === 'string' ? req.body.color.trim() : '#a855f7';
    if (name.length < 1 || name.length > 20) {
        res.status(400).json({ error: 'Tag name must be 1 to 20 characters.' });
        return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
        res.status(400).json({ error: 'Pick a valid hex color for the tag.' });
        return;
    }
    const id = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    if (!id || state.tags.some((t) => t.id === id)) {
        res.status(409).json({ error: 'A tag with that name already exists.' });
        return;
    }
    const tag = { id, name, color };
    state.tags.push(tag);
    recordModLog(actor.username, 'tag_created', name, color);
    saveState();
    broadcastAll({ type: 'tags:update', tags: state.tags });
    res.status(201).json({ tag, tags: state.tags });
});
app.delete('/api/admin/tags/:tagId', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    const { tagId } = req.params;
    if (['owner', 'admin', 'mod', 'vip'].includes(tagId)) {
        res.status(400).json({ error: 'Core role tags cannot be deleted.' });
        return;
    }
    state.tags = state.tags.filter((t) => t.id !== tagId);
    for (const u of state.users) {
        u.assignedTagIds = u.assignedTagIds.filter((id) => id !== tagId);
        if (u.activeTagId === tagId)
            u.activeTagId = u.assignedTagIds[0] ?? null;
    }
    recordModLog(actor.username, 'tag_deleted', tagId);
    saveState();
    broadcastAll({ type: 'tags:update', tags: state.tags });
    broadcastPresence();
    res.json({ ok: true, tags: state.tags });
});
app.patch('/api/admin/users/:userId', requireAuth, requireStaff, (req, res) => {
    const actor = req.user;
    const target = state.users.find((u) => u.id === req.params.userId);
    if (!target) {
        res.status(404).json({ error: 'User not found.' });
        return;
    }
    if (target.role === 'owner' && actor.role !== 'owner') {
        res.status(403).json({ error: 'Only the Owner can modify the Owner account.' });
        return;
    }
    if (actor.role === 'mod' && target.role !== 'member') {
        res.status(403).json({ error: 'Moderators can only moderate regular members.' });
        return;
    }
    const { vip, role, banAction, banReason, muteAction, muteDurationMinutes, muteReason, assignedTagIds } = req.body ?? {};
    const isAdminPlus = actor.role === 'owner' || actor.role === 'admin';
    // VIP toggle (Admin / Owner only)
    if (typeof vip === 'boolean' && isAdminPlus) {
        target.vip = vip;
        if (vip) {
            ensureDefaultTag(target, 'vip');
            extStore?.pushNotification(target.id, 'announcement', 'VIP Access Granted!', 'You now have VIP access and the VIP tag.');
        }
        else {
            target.assignedTagIds = target.assignedTagIds.filter((id) => id !== 'vip');
            if (target.activeTagId === 'vip')
                target.activeTagId = target.assignedTagIds[0] ?? null;
        }
        recordModLog(actor.username, vip ? 'vip_granted' : 'vip_removed', target.username);
    }
    // Role assignment (Owner -> admin/mod/member, Admin -> mod/member)
    if (typeof role === 'string' && (role === 'admin' || role === 'mod' || role === 'member')) {
        if (!canAssignRole(actor.role, target.role, role)) {
            res.status(403).json({ error: 'You do not have permission to assign that role.' });
            return;
        }
        const prevRole = target.role;
        target.role = role;
        if (role === 'admin') {
            ensureDefaultTag(target, 'admin');
        }
        else if (role === 'mod') {
            target.assignedTagIds = target.assignedTagIds.filter((id) => id !== 'admin');
            ensureDefaultTag(target, 'mod');
        }
        else {
            target.assignedTagIds = target.assignedTagIds.filter((id) => id !== 'admin' && id !== 'mod');
        }
        if (target.activeTagId && !target.assignedTagIds.includes(target.activeTagId)) {
            target.activeTagId = target.assignedTagIds[0] ?? null;
        }
        if (prevRole !== role) {
            const label = role === 'admin' ? 'Admin' : role === 'mod' ? 'Moderator' : 'Member';
            extStore?.pushNotification(
                target.id,
                'announcement',
                role === 'member' ? 'Role Updated' : `Promoted to ${label}!`,
                role === 'member'
                    ? `${actor.username} updated your role to Member.`
                    : `${actor.username} promoted you to ${label}. You now have access to the Staff Panel!`,
            );
        }
        recordModLog(actor.username, 'role_changed', target.username, `Set role to ${role}`);
    }
    // Ban actions: 'perm' | '1h' | 'unban' (Admin / Owner only)
    if (typeof banAction === 'string' && isAdminPlus && target.role !== 'owner') {
        const cleanReason = typeof banReason === 'string' && banReason.trim()
            ? banReason.trim().slice(0, 160)
            : null;
        if (banAction === 'perm') {
            target.banned = true;
            target.bannedUntil = null;
            target.banReason = cleanReason || 'Permanently banned by staff.';
            broadcastToUser(target.id, {
                type: 'user:banned',
                ban: { permanent: true, until: null, reason: target.banReason },
            });
            revokeUserSessions(target.id);
            recordModLog(actor.username, 'ban_perm', target.username, target.banReason);
        }
        else if (banAction === '1h') {
            target.banned = false;
            target.bannedUntil = new Date(Date.now() + ONE_HOUR_MS).toISOString();
            target.banReason = cleanReason || 'Temporarily banned for 1 hour by staff.';
            broadcastToUser(target.id, {
                type: 'user:banned',
                ban: { permanent: false, until: target.bannedUntil, reason: target.banReason },
            });
            revokeUserSessions(target.id);
            recordModLog(actor.username, 'ban_1h', target.username, target.banReason);
        }
        else if (banAction === 'unban') {
            target.banned = false;
            target.bannedUntil = null;
            target.banReason = null;
            recordModLog(actor.username, 'unban', target.username, 'Restored account access');
        }
    }
    // Mute actions: 'mute' | 'unmute' (Owner / Admin / Mod)
    if (typeof muteAction === 'string' && target.role !== 'owner') {
        const cleanReason = typeof muteReason === 'string' && muteReason.trim()
            ? muteReason.trim().slice(0, 160)
            : null;
        if (muteAction === 'mute') {
            target.muted = true;
            const mins = Number(muteDurationMinutes);
            if (Number.isFinite(mins) && mins > 0) {
                target.mutedUntil = new Date(Date.now() + Math.min(mins, 10080) * 60 * 1000).toISOString();
            }
            else {
                target.mutedUntil = null;
            }
            target.muteReason = cleanReason || 'Muted by staff.';
            broadcastToUser(target.id, {
                type: 'user:muted',
                mute: { until: target.mutedUntil, reason: target.muteReason },
            });
            recordModLog(actor.username, 'mute', target.username, target.mutedUntil ? `${mins}m — ${target.muteReason}` : `Indefinite — ${target.muteReason}`);
        }
        else if (muteAction === 'unmute') {
            target.muted = false;
            target.mutedUntil = null;
            target.muteReason = null;
            broadcastToUser(target.id, { type: 'user:unmuted' });
            recordModLog(actor.username, 'unmute', target.username);
        }
    }
    // Assign custom tags (Admin / Owner only)
    if (Array.isArray(assignedTagIds) && isAdminPlus) {
        const validIds = new Set(state.tags.map((t) => t.id));
        const filtered = assignedTagIds.filter((id) => typeof id === 'string' && validIds.has(id));
        if (target.role === 'owner' && !filtered.includes('owner'))
            filtered.unshift('owner');
        if (target.vip && !filtered.includes('vip'))
            filtered.push('vip');
        const nextTagIds = Array.from(new Set(filtered));
        const impliedRole = getImpliedStaffRoleFromTags(nextTagIds, state.tags);
        if (target.role !== 'owner' && impliedRole === 'admin' && target.role !== 'admin' && actor.role !== 'owner') {
            res.status(403).json({ error: 'Only the Owner can assign the Admin tag or role.' });
            return;
        }
        target.assignedTagIds = nextTagIds;
        if (target.activeTagId && !target.assignedTagIds.includes(target.activeTagId)) {
            target.activeTagId = target.assignedTagIds[0] ?? null;
        }
        const prevRole = target.role;
        if (syncUserRoleFromTags(target, state.tags)) {
            const label = target.role === 'admin' ? 'Admin' : 'Moderator';
            recordModLog(actor.username, 'role_changed', target.username, `Moved to staff (${label}) via tag`);
            extStore?.pushNotification(
                target.id,
                'announcement',
                `Moved to Staff (${label})`,
                `${actor.username} assigned the ${label} tag. You now have access to the Staff Panel!`,
            );
        }
        else if (prevRole !== target.role) {
            recordModLog(actor.username, 'role_changed', target.username, `Role updated to ${target.role}`);
        }
    }
    saveState();
    const pub = toPublicUser(target);
    broadcastToUser(target.id, { type: 'user:update', user: pub });
    broadcastPresence();
    res.json({ user: pub, modLogs: state.modLogs.slice(0, 40) });
});
app.post('/api/admin/rooms/:roomId/clear', requireAuth, requireStaff, (req, res) => {
    const actor = req.user;
    const room = state.rooms.find((r) => r.id === req.params.roomId);
    if (!room) {
        res.status(404).json({ error: 'Room not found.' });
        return;
    }
    room.messages = [];
    recordModLog(actor.username, 'room_cleared', `#${room.name}`, 'Cleared chat history');
    saveState();
    broadcastAll({ type: 'room:cleared', roomId: room.id });
    res.json({ ok: true, modLogs: state.modLogs.slice(0, 40) });
});
app.delete('/api/admin/rooms/:roomId', requireAuth, requireAdminOrOwner, (req, res) => {
    const actor = req.user;
    const room = state.rooms.find((r) => r.id === req.params.roomId);
    if (!room) {
        res.status(404).json({ error: 'Room not found.' });
        return;
    }
    if (room.isDefault) {
        res.status(400).json({ error: 'Default rooms cannot be deleted.' });
        return;
    }
    state.rooms = state.rooms.filter((r) => r.id !== room.id);
    recordModLog(actor.username, 'room_deleted', `#${room.name}`);
    saveState();
    broadcastAll({ type: 'room:deleted', roomId: room.id });
    res.json({ ok: true, modLogs: state.modLogs.slice(0, 40) });
});
extStore = createExtendedStore({
    dataDir: DATA_DIR,
    stateFile: STATE_FILE,
    getUsers: () => state.users,
    getOnlineUserIds: () => new Set(getOnlineUsers().map((u) => u.id)),
    getActiveTag: (u) => getActiveTag(u),
    toPublicUser: (u) => ({
        id: u.id,
        username: u.username,
        role: u.role,
        vip: u.vip,
        banned: u.banned,
        bannedUntil: u.bannedUntil,
        banReason: u.banReason,
        muted: u.muted,
        mutedUntil: u.mutedUntil,
        muteReason: u.muteReason,
        pfpIcon: u.pfpIcon,
        pfpColor: u.pfpColor,
        assignedTagIds: [...u.assignedTagIds],
        activeTagId: u.activeTagId,
        createdAt: u.createdAt,
    }),
    recordModLog,
    getModLogs: () => state.modLogs,
    getBroadcast: () => state.activeBroadcast,
    getSessionCount: () => sessions.size,
    revokeUserSessions,
    broadcastToUser,
    broadcastAll,
    saveState,
    sendDm: (senderUsername, targetUsername, content, options = {}) => {
        const isOfficial = isOfficialDmId(senderUsername);
        const canonicalSender = isOfficial ? OFFICIAL_DM_USER.username : senderUsername;
        const key = makeDmThreadKey(canonicalSender, targetUsername);
        if (!state.dms[key]) state.dms[key] = [];
        const sender = isOfficial
            ? null
            : state.users.find((u) => u.usernameLower === senderUsername.toLowerCase());
        const msg = {
            id: crypto.randomUUID(),
            authorId: isOfficial ? OFFICIAL_DM_USER.id : (sender ? sender.id : OFFICIAL_DM_USER.id),
            content,
            createdAt: new Date().toISOString(),
        };
        state.dms[key].push(msg);
        if (state.dms[key].length > 250) {
            state.dms[key] = state.dms[key].slice(-250);
        }
        saveState();
        const chatMsg = toChatMessage(msg);
        const peer = state.users.find((u) => u.usernameLower === targetUsername.toLowerCase());
        if (peer) {
            broadcastToUser(peer.id, {
                type: 'dm:message',
                threadKey: key,
                peerUsername: canonicalSender,
                message: chatMsg,
            });
            if (options.notify !== false) {
                extStore?.pushNotification(
                    peer.id,
                    'dm',
                    options.notifyTitle || `New DM from ${canonicalSender}`,
                    content.slice(0, 120),
                );
            }
        }
    },
    requireAuth,
    requireStaff,
    requireAdminOrOwner,
    extractBearer,
    listSessionsForUser: (userId) => {
        const out = [];
        for (const [tok, s] of sessions.entries()) {
            if (s.userId === userId)
                out.push({ id: tok.slice(0, 10), expiresAt: s.expiresAt });
        }
        return out;
    },
    revokeSessionByPrefix: (userId, idPrefix) => {
        for (const [tok, s] of sessions.entries()) {
            if (s.userId === userId && tok.startsWith(idPrefix)) {
                sessions.delete(tok);
                return true;
            }
        }
        return false;
    },
});
extStore.registerRoutes(app);
const cinemaStore = createCinemaStore(DATA_DIR);
cinemaStore.registerRoutes(app, { requireAuth, requireStaff });
const musicStore = createMusicStore(DATA_DIR);
musicStore.registerRoutes(app, { requireAuth, requireStaff });
// Create HTTP + WebSocket Server on the same port
const httpServer = http.createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
wss.on('connection', (ws) => {
    const client = { ws, userId: null };
    wsClients.add(client);
    // Immediately push active broadcast & maintenance state to every visitor (guests & logged-in users)
    if (state.activeBroadcast) {
        sendJson(ws, { type: 'site:broadcast', broadcast: state.activeBroadcast });
    }
    const activeMaint = getActiveMaintenance();
    if (activeMaint) {
        sendJson(ws, { type: 'site:maintenance', maintenance: activeMaint });
    }
    ws.on('message', (raw) => {
        let msg;
        try {
            msg = JSON.parse(String(raw));
        }
        catch {
            return;
        }
        const type = typeof msg.type === 'string' ? msg.type : '';
        if (type === 'auth') {
            const token = typeof msg.token === 'string' ? msg.token : undefined;
            const result = getSessionUser(token);
            if (result.ban) {
                sendJson(ws, { type: 'user:banned', ban: result.ban });
                return;
            }
            if (!result.user) {
                sendJson(ws, { type: 'auth:error', error: 'Invalid or expired session.' });
                return;
            }
            client.userId = result.user.id;
            sendJson(ws, {
                type: 'auth:ok',
                user: toPublicUser(result.user),
                tags: state.tags,
                rooms: state.rooms.map((r) => roomToSummary(r, result.user.id)),
                onlineUsers: getOnlineUsers(),
                dmThreads: getDmThreadsForUser(result.user),
                broadcast: state.activeBroadcast,
                maintenance: getActiveMaintenance(),
            });
            broadcastPresence();
            return;
        }
        if (type === 'logout') {
            client.userId = null;
            broadcastPresence();
            return;
        }
        if (!client.userId) {
            sendJson(ws, { type: 'auth:error', error: 'Authenticate first.' });
            return;
        }
        const user = state.users.find((u) => u.id === client.userId);
        if (!user) {
            client.userId = null;
            return;
        }
        syncUserExpiry(user);
        const banCheck = isBanActive(user.banned, user.bannedUntil);
        if (banCheck.active) {
            sendJson(ws, {
                type: 'user:banned',
                ban: {
                    permanent: banCheck.permanent,
                    until: banCheck.permanent ? null : user.bannedUntil,
                    reason: user.banReason,
                },
            });
            client.userId = null;
            return;
        }
        if (type === 'chat:send') {
            const muteCheck = isMuteActive(user.muted, user.mutedUntil);
            if (muteCheck.active) {
                sendJson(ws, {
                    type: 'user:muted',
                    mute: { until: user.mutedUntil, reason: user.muteReason },
                });
                sendJson(ws, { type: 'room:error', error: 'You are muted and cannot send chat messages.' });
                return;
            }
            const roomId = typeof msg.roomId === 'string' ? msg.roomId : '';
            const content = typeof msg.content === 'string' ? msg.content.trim().slice(0, 800) : '';
            if (!content)
                return;
            const room = state.rooms.find((r) => r.id === roomId);
            if (!room) {
                sendJson(ws, { type: 'room:error', error: 'Room does not exist.' });
                return;
            }
            if (!room.isDefault && !room.memberIds.includes(user.id) && user.role !== 'owner') {
                sendJson(ws, { type: 'room:error', error: 'Join this group chat before sending messages.' });
                return;
            }
            if (extStore) {
                const spam = extStore.checkChatSpam(user, content);
                if (spam.blocked) {
                    sendJson(ws, { type: 'room:error', error: `AutoMod blocked message: ${spam.reason}` });
                    return;
                }
            }
            const stored = {
                id: crypto.randomUUID(),
                authorId: user.id,
                content,
                createdAt: new Date().toISOString(),
            };
            room.messages.push(stored);
            if (room.messages.length > 250)
                room.messages = room.messages.slice(-250);
            saveState();
            broadcastRoomMessage(room, toChatMessage(stored));
            return;
        }
        if (type === 'dm:send') {
            const muteCheck = isMuteActive(user.muted, user.mutedUntil);
            if (muteCheck.active) {
                sendJson(ws, {
                    type: 'user:muted',
                    mute: { until: user.mutedUntil, reason: user.muteReason },
                });
                sendJson(ws, { type: 'room:error', error: 'You are muted and cannot send direct messages.' });
                return;
            }
            const toUsername = typeof msg.toUsername === 'string' ? msg.toUsername.trim() : '';
            const content = typeof msg.content === 'string' ? msg.content.trim().slice(0, 800) : '';
            if (!toUsername || !content)
                return;
            if (isOfficialDmId(toUsername)) {
                sendJson(ws, { type: 'room:error', error: 'You cannot reply directly to official PixelRush messages.' });
                return;
            }
            const peer = state.users.find((u) => u.usernameLower === toUsername.toLowerCase());
            if (!peer) {
                sendJson(ws, { type: 'room:error', error: `User "${toUsername}" not found.` });
                return;
            }
            if (peer.id === user.id)
                return;
            const threadKey = makeDmThreadKey(user.username, peer.username);
            const stored = {
                id: crypto.randomUUID(),
                authorId: user.id,
                content,
                createdAt: new Date().toISOString(),
            };
            if (!state.dms[threadKey])
                state.dms[threadKey] = [];
            state.dms[threadKey].push(stored);
            if (state.dms[threadKey].length > 250) {
                state.dms[threadKey] = state.dms[threadKey].slice(-250);
            }
            saveState();
            const chatMsg = toChatMessage(stored);
            broadcastToUser(user.id, {
                type: 'dm:message',
                threadKey,
                peerUsername: peer.username,
                message: chatMsg,
            });
            broadcastToUser(peer.id, {
                type: 'dm:message',
                threadKey,
                peerUsername: user.username,
                message: chatMsg,
            });
            extStore?.pushNotification(peer.id, 'dm', `New DM from ${user.username}`, content.slice(0, 120));
            return;
        }
    });
    ws.on('close', () => {
        wsClients.delete(client);
        if (client.userId)
            broadcastPresence();
    });
});
// Mount Vite in development or static dist in production
async function startServer() {
    if (!IS_PROD) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    else {
        const distDir = path.resolve(__dirname, 'dist');
        app.use('/PixelRushWeb', express.static(distDir));
        app.use(express.static(distDir));
        app.get('*', (req, res) => {
            if (req.path.startsWith('/api/') || req.path.startsWith('/assets/') || req.path.startsWith('/PixelRushWeb/assets/') || /\.[a-z0-9]+$/i.test(req.path)) {
                res.status(404).end();
                return;
            }
            res.sendFile(path.join(distDir, 'index.html'));
        });
    }
    httpServer.listen(PORT, '0.0.0.0', () => {
        console.log(`PixelRush server running at http://localhost:${PORT}`);
    });
}
startServer();
