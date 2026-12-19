import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BADGE_CATALOG, DAILY_CHALLENGES, DEFAULT_FEATURES, SHOP_CATALOG, TICKET_CATEGORIES, checkSpamText, computeLevelFromXp, } from '../src/utils/pixelrushLogic.js';
const DEFAULT_EXT = (dataDir) => ({
    userExt: {},
    transactions: [],
    staffApplications: [],
    promoCodes: [
        {
            code: 'XMAS2026',
            coins: 150,
            maxUses: 500,
            usedBy: [],
            active: true,
            createdBy: 'PixelRush',
            createdAt: new Date().toISOString(),
        },
        {
            code: 'SNOWDAY',
            coins: 75,
            maxUses: 500,
            usedBy: [],
            active: true,
            createdBy: 'PixelRush',
            createdAt: new Date().toISOString(),
        },
    ],
    forums: [
        {
            id: 'welcome-xmas',
            author: 'PixelRush',
            authorRole: 'owner',
            category: 'Discussion',
            title: 'Welcome to PixelRush Christmas Edition!',
            content: 'Check out the new XP & Levels hub, claim your daily RushCoins streak, try the festive snow theme, and drop your favorite built-in games below.',
            likes: [],
            comments: [],
            createdAt: new Date().toISOString(),
        },
        {
            id: 'poll-next-tourney',
            author: 'PixelRush',
            authorRole: 'owner',
            category: 'Poll',
            title: 'Which game should host the Holiday Tournament?',
            content: 'Vote for the main event bracket! Top choice becomes the featured Christmas Cup.',
            pollOptions: [
                { id: 'opt-1', label: 'Build Duel 1v1', voterIds: [] },
                { id: 'opt-2', label: 'Spike Dash', voterIds: [] },
                { id: 'opt-3', label: 'Cyber Glide', voterIds: [] },
                { id: 'opt-4', label: 'Neon Cross', voterIds: [] },
            ],
            likes: [],
            comments: [],
            createdAt: new Date().toISOString(),
        },
    ],
    reviews: [],
    tournaments: [
        {
            id: 'xmas-cup-2026',
            title: 'Christmas Arcade Cup',
            gameTitle: 'Build Duel 1v1',
            status: 'Registration',
            startsAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
            prizeCoins: 500,
            participants: [],
            matches: [],
            champion: null,
            createdBy: 'PixelRush',
        },
        {
            id: 'winter-sprint',
            title: 'Winter Speedrun Open',
            gameTitle: 'Spike Dash',
            status: 'Registration',
            startsAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
            prizeCoins: 350,
            participants: [],
            matches: [],
            champion: null,
            createdBy: 'PixelRush',
        },
    ],
    warnings: [],
    reports: [],
    appeals: [],
    tickets: [],
    staffChat: [
        {
            id: 'staff-welcome',
            author: 'System',
            role: 'owner',
            content: 'Private Staff Channel ready. All moderation actions are logged automatically.',
            createdAt: new Date().toISOString(),
        },
    ],
    staffRecords: [
        {
            id: 'handbook-1',
            kind: 'training',
            title: 'Moderation Handbook v2',
            detail: 'Issue clear warnings before temporary mutes, document case numbers, and escalate ban appeals to Admin/Owner.',
            author: 'System',
            status: 'Active',
            createdAt: new Date().toISOString(),
        },
        {
            id: 'event-1',
            kind: 'calendar',
            title: 'Holiday Community Check-In',
            detail: 'Review open tickets, tournament registrations, and soundboard submissions.',
            author: 'System',
            date: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().slice(0, 10),
            status: 'Scheduled',
            createdAt: new Date().toISOString(),
        },
    ],
    customRanks: [
        { id: 'event-lead', name: 'Event Lead', color: '#f59e0b', permissions: ['tournaments', 'announcements', 'forums'] },
        { id: 'support-agent', name: 'Support Agent', color: '#38bdf8', permissions: ['tickets', 'warnings'] },
    ],
    features: { ...DEFAULT_FEATURES },
    bugs: [],
    customSounds: [],
    backups: [],
    securityAlerts: [],
    permissionHistory: [],
    automationLog: [
        {
            id: crypto.randomUUID(),
            rule: 'System Boot',
            detail: `Smart automation initialized. State directory: ${path.basename(dataDir)}.`,
            createdAt: new Date().toISOString(),
        },
    ],
    caseCounter: 100,
    ticketCounter: 1000,
    startedAt: Date.now(),
    lastError: null,
});
function defaultUserExt() {
    return {
        xp: 0,
        rushCoins: 50,
        loginStreak: 0,
        lastDailyClaim: null,
        bio: '',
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
        email: null,
        emailVerified: false,
        verifyCode: null,
        twoFactorEnabled: false,
        twoFactorSecret: null,
        recoveryCodeHash: null,
        friendIds: [],
        incomingFriendIds: [],
        outgoingFriendIds: [],
        blockedIds: [],
        warningsCount: 0,
        department: null,
        customRankId: null,
        loginHistory: [],
        notifications: [],
    };
}
// Minimal Base32 + RFC 6238 TOTP (zero external deps)
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function generateBase32Secret(len = 20) {
    const bytes = crypto.randomBytes(len);
    let out = '';
    for (let i = 0; i < len; i++)
        out += B32[bytes[i] % 32];
    return out;
}
function decodeBase32(input) {
    const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let value = 0;
    const out = [];
    for (const ch of clean) {
        const idx = B32.indexOf(ch);
        if (idx < 0)
            continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }
    return Buffer.from(out);
}
function hotp(secret, counter) {
    const key = decodeBase32(secret);
    const buf = Buffer.alloc(8);
    buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
    buf.writeUInt32BE(counter >>> 0, 4);
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code = ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(code % 1_000_000).padStart(6, '0');
}
function verifyTotp(secret, code) {
    const clean = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean))
        return false;
    const step = Math.floor(Date.now() / 30_000);
    return [-1, 0, 1].some((d) => hotp(secret, step + d) === clean);
}
function todayKey() {
    return new Date().toISOString().slice(0, 10);
}
export function createExtendedStore(deps) {
    const extFile = path.join(deps.dataDir, 'pixelrush-extended.json');
    const backupDir = path.join(deps.dataDir, 'backups');
    let ext = DEFAULT_EXT(deps.dataDir);
    try {
        if (fs.existsSync(extFile)) {
            const parsed = JSON.parse(fs.readFileSync(extFile, 'utf8'));
            ext = {
                ...DEFAULT_EXT(deps.dataDir),
                ...parsed,
                features: { ...DEFAULT_FEATURES, ...(parsed.features || {}) },
                startedAt: Date.now(),
            };
        }
    }
    catch {
        ext = DEFAULT_EXT(deps.dataDir);
    }
    function saveExt() {
        try {
            fs.mkdirSync(deps.dataDir, { recursive: true });
            const tmp = `${extFile}.tmp`;
            fs.writeFileSync(tmp, JSON.stringify(ext, null, 2), 'utf8');
            fs.renameSync(tmp, extFile);
        }
        catch (err) {
            ext.lastError = err instanceof Error ? err.message : 'Failed to save extended state';
        }
    }
    function getUserExt(userId) {
        if (!ext.userExt[userId]) {
            ext.userExt[userId] = defaultUserExt();
        }
        return ext.userExt[userId];
    }
    function pushNotification(userId, type, title, body) {
        const ux = getUserExt(userId);
        const note = {
            id: crypto.randomUUID(),
            type,
            title,
            body,
            read: false,
            createdAt: new Date().toISOString(),
        };
        ux.notifications.unshift(note);
        if (ux.notifications.length > 50)
            ux.notifications = ux.notifications.slice(0, 50);
        deps.broadcastToUser(userId, { type: 'notification:new', notification: note });
    }
    function logAutomation(rule, detail) {
        ext.automationLog.unshift({
            id: crypto.randomUUID(),
            rule,
            detail,
            createdAt: new Date().toISOString(),
        });
        if (ext.automationLog.length > 60)
            ext.automationLog = ext.automationLog.slice(0, 60);
    }
    function logSecurity(severity, message, username) {
        ext.securityAlerts.unshift({
            id: crypto.randomUUID(),
            severity,
            message,
            username,
            createdAt: new Date().toISOString(),
        });
        if (ext.securityAlerts.length > 60)
            ext.securityAlerts = ext.securityAlerts.slice(0, 60);
    }
    function awardCoins(user, delta, reason, actor = 'System') {
        const ux = getUserExt(user.id);
        ux.rushCoins = Math.max(0, ux.rushCoins + delta);
        ext.transactions.unshift({
            id: crypto.randomUUID(),
            userId: user.id,
            username: user.username,
            delta,
            reason,
            actor,
            createdAt: new Date().toISOString(),
        });
        if (ext.transactions.length > 250)
            ext.transactions = ext.transactions.slice(0, 250);
    }
    function grantBadge(userId, badgeId) {
        const ux = getUserExt(userId);
        if (ux.unlockedBadgeIds.includes(badgeId))
            return false;
        ux.unlockedBadgeIds.push(badgeId);
        const def = BADGE_CATALOG.find((b) => b.id === badgeId);
        if (def) {
            pushNotification(userId, 'achievement', `Badge Unlocked: ${def.name}`, def.description);
            logAutomation('Auto Achievement', `Awarded "${def.name}" badge.`);
        }
        return true;
    }
    function awardXp(user, amount) {
        const ux = getUserExt(user.id);
        const prevLevel = computeLevelFromXp(ux.xp).level;
        ux.xp = Math.max(0, ux.xp + amount);
        const next = computeLevelFromXp(ux.xp);
        const leveledUp = next.level > prevLevel;
        if (leveledUp) {
            awardCoins(user, 25 * (next.level - prevLevel), `Level ${next.level} bonus`, 'System');
            pushNotification(user.id, 'achievement', `Level Up! Level ${next.level}`, `You earned +${25 * (next.level - prevLevel)} RushCoins.`);
        }
        if (next.level >= 5)
            grantBadge(user.id, 'level-5');
        if (next.level >= 10)
            grantBadge(user.id, 'level-10');
        return { leveledUp, level: next.level, xp: ux.xp };
    }
    function enrichPublicUser(base, userId) {
        const ux = getUserExt(userId);
        const lvl = computeLevelFromXp(ux.xp);
        return {
            ...base,
            xp: ux.xp,
            level: lvl.level,
            rushCoins: ux.rushCoins,
            loginStreak: ux.loginStreak,
            lastDailyClaim: ux.lastDailyClaim,
            bio: ux.bio,
            avatarFrame: ux.avatarFrame,
            nameColor: ux.nameColor,
            profileBg: ux.profileBg,
            equippedBadgeId: ux.equippedBadgeId,
            ownedItemIds: ux.ownedItemIds,
            unlockedBadgeIds: ux.unlockedBadgeIds,
            gamesPlayed: ux.gamesPlayed,
            email: ux.email,
            emailVerified: ux.emailVerified,
            twoFactorEnabled: ux.twoFactorEnabled,
            friendIds: ux.friendIds,
            incomingFriendIds: ux.incomingFriendIds,
            outgoingFriendIds: ux.outgoingFriendIds,
            blockedIds: ux.blockedIds,
            warningsCount: ux.warningsCount,
            department: ux.department,
            customRankId: ux.customRankId,
        };
    }
    function recordLogin(user, ip, userAgent, success) {
        const ux = getUserExt(user.id);
        ux.loginHistory.unshift({
            id: crypto.randomUUID(),
            ip,
            userAgent: userAgent.slice(0, 120),
            success,
            createdAt: new Date().toISOString(),
        });
        if (ux.loginHistory.length > 25)
            ux.loginHistory = ux.loginHistory.slice(0, 25);
        if (!success) {
            const recentFails = ux.loginHistory.slice(0, 5).filter((l) => !l.success).length;
            if (recentFails >= 3) {
                logSecurity('warning', `Multiple failed logins detected for ${user.username} (${ip}).`, user.username);
            }
        }
        saveExt();
    }
    function onUserSignup(user) {
        getUserExt(user.id);
        pushNotification(user.id, 'system', 'Welcome to PixelRush!', 'Merry Christmas! You started with 50 RushCoins. Check the XP & Coins tab to claim your daily reward.');
        logAutomation('Welcome Message', `Sent onboarding welcome & 50 starter RushCoins to ${user.username}.`);
        saveExt();
    }
    function createBackup(actor) {
        fs.mkdirSync(backupDir, { recursive: true });
        const id = `bk-${Date.now()}`;
        const filename = `${id}.json`;
        const full = path.join(backupDir, filename);
        const payload = {
            createdAt: new Date().toISOString(),
            createdBy: actor,
            mainState: fs.existsSync(deps.stateFile) ? JSON.parse(fs.readFileSync(deps.stateFile, 'utf8')) : null,
            extendedState: ext,
        };
        const serialized = JSON.stringify(payload, null, 2);
        fs.writeFileSync(full, serialized, 'utf8');
        const rec = {
            id,
            filename,
            sizeBytes: Buffer.byteLength(serialized, 'utf8'),
            createdBy: actor,
            createdAt: new Date().toISOString(),
        };
        ext.backups.unshift(rec);
        if (ext.backups.length > 25)
            ext.backups = ext.backups.slice(0, 25);
        saveExt();
        return rec;
    }
    function autoAssignStaff() {
        const staff = deps.getUsers().filter((u) => u.role === 'mod' || u.role === 'admin' || u.role === 'owner');
        if (staff.length === 0)
            return null;
        const picked = staff[Math.floor(Math.random() * staff.length)];
        return picked.username;
    }
    function nextCaseNumber() {
        ext.caseCounter += 1;
        return `PR-${ext.caseCounter}`;
    }
    function nextTicketCode() {
        ext.ticketCounter += 1;
        return `TK-${ext.ticketCounter}`;
    }
    function checkChatSpam(user, content) {
        const res = checkSpamText(content);
        if (res.flagged) {
            ext.reports.unshift({
                id: crypto.randomUUID(),
                caseNumber: nextCaseNumber(),
                reporter: 'AutoMod',
                targetType: 'message',
                targetRef: user.username,
                reason: `Spam alert: ${res.reason}`,
                evidence: content.slice(0, 220),
                priority: 'Medium',
                status: 'Open',
                assignedTo: autoAssignStaff(),
                createdAt: new Date().toISOString(),
            });
            logAutomation('Spam Filter', `Flagged message from ${user.username}: ${res.reason}`);
            saveExt();
            return { blocked: true, reason: res.reason };
        }
        return { blocked: false, reason: null };
    }
    function registerRoutes(app) {
        const getUser = (req) => req.user;
        const requireOwner = (req, res, next) => {
            const u = getUser(req);
            if (!u || u.role !== 'owner') {
                res.status(403).json({ error: 'Owner permission required.' });
                return;
            }
            next();
        };
        // Public site feature flags
        app.get('/api/features', (_req, res) => {
            res.json({ features: ext.features });
        });
        // === XP, DAILY REWARDS, CHALLENGES & LEADERBOARD ===
        app.post('/api/xp/game-played', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const today = todayKey();
            if (ux.dailyPlaysDate !== today) {
                ux.dailyPlaysDate = today;
                ux.dailyPlaysCount = 0;
            }
            ux.gamesPlayed += 1;
            ux.dailyPlaysCount += 1;
            const xpRes = awardXp(user, 25);
            awardCoins(user, 10, 'Played a game', 'System');
            pushNotification(user.id, 'economy', '+25 XP & +10 RushCoins', 'Reward earned for playing a game!');
            if (ux.gamesPlayed >= 10)
                grantBadge(user.id, 'gamer-10');
            saveExt();
            res.json({
                user: enrichPublicUser(deps.toPublicUser(user), user.id),
                awardedXp: 25,
                awardedCoins: 10,
                leveledUp: xpRes.leveledUp,
            });
        });
        app.post('/api/daily/claim', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const today = todayKey();
            if (ux.lastDailyClaim === today) {
                res.status(400).json({ error: 'Daily reward already claimed today. Come back tomorrow!' });
                return;
            }
            const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
            ux.loginStreak = ux.lastDailyClaim === yesterday ? ux.loginStreak + 1 : 1;
            ux.lastDailyClaim = today;
            const coinBonus = Math.min(200, 40 + ux.loginStreak * 15);
            const xpBonus = Math.min(250, 50 + ux.loginStreak * 10);
            awardCoins(user, coinBonus, `Daily login streak (Day ${ux.loginStreak})`, 'System');
            const xpRes = awardXp(user, xpBonus);
            pushNotification(
                user.id,
                'economy',
                `Daily Reward: +${coinBonus} RC & +${xpBonus} XP`,
                `Day ${ux.loginStreak} login streak bonus claimed!`,
            );
            if (ux.loginStreak >= 3)
                grantBadge(user.id, 'streak-3');
            if (ux.loginStreak >= 7)
                grantBadge(user.id, 'streak-7');
            saveExt();
            res.json({
                user: enrichPublicUser(deps.toPublicUser(user), user.id),
                streak: ux.loginStreak,
                coins: coinBonus,
                xp: xpBonus,
                leveledUp: xpRes.leveledUp,
            });
        });
        app.get('/api/challenges', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const today = todayKey();
            const reviewedToday = ext.reviews.some((r) => r.authorId === user.id && r.createdAt.slice(0, 10) === today);
            const forumToday = ext.forums.some((f) => f.author === user.username && f.createdAt.slice(0, 10) === today);
            const playsToday = ux.dailyPlaysDate === today ? ux.dailyPlaysCount : 0;
            const list = DAILY_CHALLENGES.map((c) => {
                let progress = 0;
                let goal = 1;
                if (c.id === 'play-3') {
                    progress = Math.min(3, playsToday);
                    goal = 3;
                }
                else if (c.id === 'review-1') {
                    progress = reviewedToday ? 1 : 0;
                }
                else if (c.id === 'forum-1') {
                    progress = forumToday ? 1 : 0;
                }
                return {
                    ...c,
                    progress,
                    goal,
                    completed: progress >= goal,
                    claimed: ux.dailyClaims[c.id] === today,
                };
            });
            res.json({ challenges: list });
        });
        app.post('/api/challenges/:id/claim', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const today = todayKey();
            const def = DAILY_CHALLENGES.find((c) => c.id === req.params.id);
            if (!def) {
                res.status(404).json({ error: 'Challenge not found.' });
                return;
            }
            if (ux.dailyClaims[def.id] === today) {
                res.status(400).json({ error: 'Challenge already claimed today.' });
                return;
            }
            const ok = (def.id === 'play-3' && ux.dailyPlaysDate === today && ux.dailyPlaysCount >= 3) ||
                (def.id === 'review-1' &&
                    ext.reviews.some((r) => r.authorId === user.id && r.createdAt.slice(0, 10) === today)) ||
                (def.id === 'forum-1' &&
                    ext.forums.some((f) => f.author === user.username && f.createdAt.slice(0, 10) === today));
            if (!ok) {
                res.status(400).json({ error: 'Complete this challenge first to claim rewards.' });
                return;
            }
            ux.dailyClaims[def.id] = today;
            awardCoins(user, def.coinReward, `Challenge: ${def.title}`, 'System');
            awardXp(user, def.xpReward);
            pushNotification(
                user.id,
                'economy',
                `Challenge Reward: +${def.coinReward} RC & +${def.xpReward} XP`,
                def.title,
            );
            saveExt();
            res.json({ user: enrichPublicUser(deps.toPublicUser(user), user.id), def });
        });
        app.get('/api/leaderboard', (_req, res) => {
            const online = deps.getOnlineUserIds();
            const rows = deps
                .getUsers()
                .map((u) => {
                const ux = getUserExt(u.id);
                const lvl = computeLevelFromXp(ux.xp);
                return {
                    id: u.id,
                    username: u.username,
                    role: u.role,
                    vip: u.vip,
                    pfpIcon: u.pfpIcon,
                    pfpColor: u.pfpColor,
                    nameColor: ux.nameColor,
                    avatarFrame: ux.avatarFrame,
                    xp: ux.xp,
                    level: lvl.level,
                    rushCoins: ux.rushCoins,
                    gamesPlayed: ux.gamesPlayed,
                    loginStreak: ux.loginStreak,
                    online: online.has(u.id),
                };
            })
                .sort((a, b) => b.xp - a.xp || b.gamesPlayed - a.gamesPlayed)
                .slice(0, 30);
            res.json({ leaderboard: rows });
        });
        // === RUSHCOINS SHOP, INVENTORY, PROMO CODES & TRANSACTIONS ===
        app.get('/api/shop', (_req, res) => {
            res.json({ items: SHOP_CATALOG, badges: BADGE_CATALOG });
        });
        app.post('/api/shop/buy', deps.requireAuth, (req, res) => {
            if (!ext.features.shop) {
                res.status(403).json({ error: 'Shop is temporarily disabled.' });
                return;
            }
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId : '';
            const item = SHOP_CATALOG.find((i) => i.id === itemId);
            if (!item) {
                res.status(404).json({ error: 'Item not found.' });
                return;
            }
            if (ux.ownedItemIds.includes(item.id)) {
                res.status(400).json({ error: 'You already own this item.' });
                return;
            }
            if (ux.rushCoins < item.price) {
                res.status(400).json({ error: `Need ${item.price} RushCoins (you have ${ux.rushCoins}).` });
                return;
            }
            awardCoins(user, -item.price, `Purchased ${item.name}`, user.username);
            ux.ownedItemIds.push(item.id);
            if (item.category === 'badge')
                grantBadge(user.id, item.id);
            saveExt();
            res.json({ user: enrichPublicUser(deps.toPublicUser(user), user.id), item });
        });
        app.post('/api/inventory/equip', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const { slot, itemId } = req.body || {};
            const val = typeof itemId === 'string' && itemId ? itemId : null;
            if (val && slot !== 'badge' && !ux.ownedItemIds.includes(val)) {
                res.status(400).json({ error: 'You do not own this item.' });
                return;
            }
            if (slot === 'frame')
                ux.avatarFrame = val;
            else if (slot === 'nameColor')
                ux.nameColor = val;
            else if (slot === 'background')
                ux.profileBg = val;
            else if (slot === 'badge') {
                if (val && !ux.unlockedBadgeIds.includes(val)) {
                    res.status(400).json({ error: 'You have not unlocked this badge.' });
                    return;
                }
                ux.equippedBadgeId = val;
            }
            else {
                res.status(400).json({ error: 'Invalid equipment slot.' });
                return;
            }
            saveExt();
            res.json({ user: enrichPublicUser(deps.toPublicUser(user), user.id) });
        });
        app.post('/api/promo/redeem', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
            const promo = ext.promoCodes.find((p) => p.code === code && p.active);
            if (!promo) {
                res.status(404).json({ error: 'Invalid or expired promo code.' });
                return;
            }
            if (promo.usedBy.includes(user.id)) {
                res.status(400).json({ error: 'You already redeemed this code.' });
                return;
            }
            if (promo.usedBy.length >= promo.maxUses) {
                res.status(400).json({ error: 'This promo code has reached its usage limit.' });
                return;
            }
            promo.usedBy.push(user.id);
            awardCoins(user, promo.coins, `Promo code ${promo.code}`, 'Promo');
            pushNotification(user.id, 'economy', `Promo Redeemed: ${promo.code}`, `+${promo.coins} RushCoins added to your balance!`);
            saveExt();
            res.json({ user: enrichPublicUser(deps.toPublicUser(user), user.id), coins: promo.coins, code: promo.code });
        });
        app.get('/api/economy/transactions', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const mine = ext.transactions.filter((t) => t.userId === user.id).slice(0, 60);
            res.json({ transactions: mine });
        });
        // === USER PROFILES, BIO, FRIENDS, BLOCK & NOTIFICATIONS ===
        app.get('/api/profiles/:username', (req, res) => {
            const target = deps.getUsers().find((u) => u.usernameLower === req.params.username.toLowerCase());
            if (!target) {
                res.status(404).json({ error: 'Player not found.' });
                return;
            }
            const ux = getUserExt(target.id);
            const lvl = computeLevelFromXp(ux.xp);
            res.json({
                profile: {
                    id: target.id,
                    username: target.username,
                    role: target.role,
                    vip: target.vip,
                    pfpIcon: target.pfpIcon,
                    pfpColor: target.pfpColor,
                    activeTag: deps.getActiveTag(target),
                    xp: ux.xp,
                    level: lvl.level,
                    bio: ux.bio,
                    avatarFrame: ux.avatarFrame,
                    nameColor: ux.nameColor,
                    profileBg: ux.profileBg,
                    equippedBadgeId: ux.equippedBadgeId,
                    unlockedBadgeIds: ux.unlockedBadgeIds,
                    gamesPlayed: ux.gamesPlayed,
                    online: deps.getOnlineUserIds().has(target.id),
                    createdAt: target.createdAt,
                    department: ux.department,
                },
            });
        });
        app.patch('/api/profile/bio', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 220) : '';
            ux.bio = bio;
            saveExt();
            res.json({ user: enrichPublicUser(deps.toPublicUser(user), user.id) });
        });
        app.get('/api/friends', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const online = deps.getOnlineUserIds();
            const mapUser = (id) => {
                const u = deps.getUsers().find((x) => x.id === id);
                if (!u)
                    return null;
                const uExt = getUserExt(u.id);
                return {
                    id: u.id,
                    username: u.username,
                    pfpIcon: u.pfpIcon,
                    pfpColor: u.pfpColor,
                    role: u.role,
                    online: online.has(u.id),
                    level: computeLevelFromXp(uExt.xp).level,
                    nameColor: uExt.nameColor,
                };
            };
            res.json({
                friends: ux.friendIds.map(mapUser).filter(Boolean),
                incoming: ux.incomingFriendIds.map(mapUser).filter(Boolean),
                outgoing: ux.outgoingFriendIds.map(mapUser).filter(Boolean),
                blocked: ux.blockedIds.map(mapUser).filter(Boolean),
            });
        });
        app.post('/api/friends/request', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const targetName = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
            const target = deps.getUsers().find((u) => u.usernameLower === targetName);
            if (!target || target.id === user.id) {
                res.status(404).json({ error: 'Player not found.' });
                return;
            }
            const uExt = getUserExt(user.id);
            const tExt = getUserExt(target.id);
            if (uExt.friendIds.includes(target.id)) {
                res.status(400).json({ error: 'Already friends!' });
                return;
            }
            if (uExt.incomingFriendIds.includes(target.id)) {
                uExt.incomingFriendIds = uExt.incomingFriendIds.filter((i) => i !== target.id);
                tExt.outgoingFriendIds = tExt.outgoingFriendIds.filter((i) => i !== user.id);
                uExt.friendIds.push(target.id);
                tExt.friendIds.push(user.id);
                pushNotification(target.id, 'friend', 'Friend Request Accepted', `${user.username} is now your friend!`);
            }
            else if (!uExt.outgoingFriendIds.includes(target.id)) {
                uExt.outgoingFriendIds.push(target.id);
                tExt.incomingFriendIds.push(user.id);
                pushNotification(target.id, 'friend', 'New Friend Request', `${user.username} sent you a friend request.`);
            }
            saveExt();
            res.json({ ok: true, user: enrichPublicUser(deps.toPublicUser(user), user.id) });
        });
        app.post('/api/friends/respond', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const fromId = typeof req.body?.userId === 'string' ? req.body.userId : '';
            const accept = Boolean(req.body?.accept);
            const uExt = getUserExt(user.id);
            const tExt = getUserExt(fromId);
            uExt.incomingFriendIds = uExt.incomingFriendIds.filter((i) => i !== fromId);
            tExt.outgoingFriendIds = tExt.outgoingFriendIds.filter((i) => i !== user.id);
            if (accept && !uExt.friendIds.includes(fromId)) {
                uExt.friendIds.push(fromId);
                if (!tExt.friendIds.includes(user.id))
                    tExt.friendIds.push(user.id);
                pushNotification(fromId, 'friend', 'Friend Added', `${user.username} accepted your friend request.`);
            }
            saveExt();
            res.json({ ok: true, user: enrichPublicUser(deps.toPublicUser(user), user.id) });
        });
        app.post('/api/users/block', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const targetId = typeof req.body?.userId === 'string' ? req.body.userId : '';
            const uExt = getUserExt(user.id);
            if (uExt.blockedIds.includes(targetId)) {
                uExt.blockedIds = uExt.blockedIds.filter((i) => i !== targetId);
            }
            else if (targetId && targetId !== user.id) {
                uExt.blockedIds.push(targetId);
            }
            saveExt();
            res.json({ ok: true, blockedIds: uExt.blockedIds });
        });
        app.get('/api/notifications', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            res.json({ notifications: getUserExt(user.id).notifications });
        });
        app.post('/api/notifications/read-all', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            getUserExt(user.id).notifications.forEach((n) => {
                n.read = true;
            });
            saveExt();
            res.json({ ok: true });
        });
        app.post('/api/notifications/:id/read', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const note = getUserExt(user.id).notifications.find((n) => n.id === req.params.id);
            if (note) {
                note.read = true;
                saveExt();
            }
            res.json({ ok: true });
        });
        app.delete('/api/notifications', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            getUserExt(user.id).notifications = [];
            saveExt();
            res.json({ ok: true });
        });
        // === SECURITY: 2FA, EMAIL VERIFICATION, LOGIN HISTORY & SESSIONS ===
        app.get('/api/security/overview', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            res.json({
                email: ux.email,
                emailVerified: ux.emailVerified,
                twoFactorEnabled: ux.twoFactorEnabled,
                loginHistory: ux.loginHistory,
                sessions: deps.listSessionsForUser(user.id),
            });
        });
        app.post('/api/security/email', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                res.status(400).json({ error: 'Enter a valid email address.' });
                return;
            }
            ux.email = email;
            ux.emailVerified = false;
            ux.verifyCode = String(crypto.randomInt(100000, 999999));
            saveExt();
            res.json({ ok: true, email, demoVerifyCode: ux.verifyCode, note: 'Enter this verification code to confirm your email (no outbound mail server attached).' });
        });
        app.post('/api/security/email/verify', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
            if (!ux.verifyCode || code !== ux.verifyCode) {
                res.status(400).json({ error: 'Invalid verification code.' });
                return;
            }
            ux.emailVerified = true;
            ux.verifyCode = null;
            saveExt();
            res.json({ ok: true, emailVerified: true });
        });
        app.post('/api/security/2fa/setup', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const secret = generateBase32Secret(20);
            ux.twoFactorSecret = secret;
            ux.twoFactorEnabled = false;
            saveExt();
            res.json({
                secret,
                otpauthUrl: `otpauth://totp/PixelRush:${encodeURIComponent(user.username)}?secret=${secret}&issuer=PixelRush`,
            });
        });
        app.post('/api/security/2fa/verify', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
            if (!ux.twoFactorSecret || !verifyTotp(ux.twoFactorSecret, code)) {
                res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
                return;
            }
            ux.twoFactorEnabled = true;
            const recovery = crypto.randomBytes(6).toString('hex').toUpperCase();
            ux.recoveryCodeHash = crypto.createHash('sha256').update(recovery).digest('hex');
            saveExt();
            res.json({ ok: true, twoFactorEnabled: true, recoveryCode: recovery });
        });
        app.post('/api/security/2fa/disable', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ux = getUserExt(user.id);
            ux.twoFactorEnabled = false;
            ux.twoFactorSecret = null;
            saveExt();
            res.json({ ok: true, twoFactorEnabled: false });
        });
        app.delete('/api/security/sessions/:id', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const removed = deps.revokeSessionByPrefix(user.id, req.params.id);
            res.json({ ok: removed });
        });
        // === COMMUNITY FORUMS & POLLS ===
        app.get('/api/forums', (_req, res) => {
            res.json({ posts: ext.forums.slice(0, 60) });
        });
        app.post('/api/forums', deps.requireAuth, (req, res) => {
            if (!ext.features.forums) {
                res.status(403).json({ error: 'Community Forums are currently disabled.' });
                return;
            }
            const user = getUser(req);
            const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
            const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 1600) : '';
            const category = (['Discussion', 'Game Recommendation', 'Poll', 'Showcase'].includes(req.body?.category)
                ? req.body.category
                : 'Discussion');
            if (!title || !content) {
                res.status(400).json({ error: 'Title and content are required.' });
                return;
            }
            const rawOptions = Array.isArray(req.body?.pollOptions) ? req.body.pollOptions : [];
            const pollOptions = category === 'Poll'
                ? rawOptions
                    .map((o) => (typeof o === 'string' ? o.trim().slice(0, 80) : ''))
                    .filter(Boolean)
                    .slice(0, 6)
                    .map((label, idx) => ({ id: `opt-${idx + 1}`, label, voterIds: [] }))
                : undefined;
            const post = {
                id: crypto.randomUUID(),
                author: user.username,
                authorRole: user.role,
                category,
                title,
                content,
                gameId: typeof req.body?.gameId === 'string' ? req.body.gameId : null,
                pollOptions,
                likes: [],
                comments: [],
                createdAt: new Date().toISOString(),
            };
            ext.forums.unshift(post);
            awardXp(user, 20);
            pushNotification(user.id, 'xp', '+20 XP Earned', `Thanks for posting "${title}" in the Community Forum!`);
            grantBadge(user.id, 'social-star');
            saveExt();
            res.json({ post });
        });
        app.post('/api/forums/:id/like', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const post = ext.forums.find((p) => p.id === req.params.id);
            if (!post) {
                res.status(404).json({ error: 'Post not found.' });
                return;
            }
            if (post.likes.includes(user.id))
                post.likes = post.likes.filter((i) => i !== user.id);
            else
                post.likes.push(user.id);
            saveExt();
            res.json({ post });
        });
        app.post('/api/forums/:id/vote', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const post = ext.forums.find((p) => p.id === req.params.id);
            const optionId = typeof req.body?.optionId === 'string' ? req.body.optionId : '';
            if (!post || !post.pollOptions) {
                res.status(404).json({ error: 'Poll not found.' });
                return;
            }
            post.pollOptions.forEach((opt) => {
                opt.voterIds = opt.voterIds.filter((id) => id !== user.id);
                if (opt.id === optionId)
                    opt.voterIds.push(user.id);
            });
            saveExt();
            res.json({ post });
        });
        app.post('/api/forums/:id/comment', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const post = ext.forums.find((p) => p.id === req.params.id);
            const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 600) : '';
            if (!post || !content) {
                res.status(400).json({ error: 'Comment content is required.' });
                return;
            }
            post.comments.push({
                id: crypto.randomUUID(),
                author: user.username,
                authorRole: user.role,
                content,
                createdAt: new Date().toISOString(),
            });
            saveExt();
            res.json({ post });
        });
        // === GAME REVIEWS ===
        app.get('/api/games/:gameId/reviews', (req, res) => {
            const list = ext.reviews.filter((r) => r.gameId === req.params.gameId);
            const avg = list.length > 0
                ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1))
                : 0;
            res.json({ reviews: list, averageRating: avg, count: list.length });
        });
        app.post('/api/games/:gameId/reviews', deps.requireAuth, (req, res) => {
            if (!ext.features.reviews) {
                res.status(403).json({ error: 'Reviews are currently disabled.' });
                return;
            }
            const user = getUser(req);
            const rating = Math.max(1, Math.min(5, Math.round(Number(req.body?.rating) || 5)));
            const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 500) : '';
            if (!content) {
                res.status(400).json({ error: 'Write a short review before submitting.' });
                return;
            }
            const review = {
                id: crypto.randomUUID(),
                gameId: req.params.gameId,
                author: user.username,
                authorId: user.id,
                rating,
                content,
                likes: [],
                reportedBy: [],
                createdAt: new Date().toISOString(),
            };
            ext.reviews.unshift(review);
            awardXp(user, 15);
            pushNotification(user.id, 'xp', '+15 XP Earned', 'Thanks for submitting a game review!');
            grantBadge(user.id, 'reviewer');
            saveExt();
            res.json({ review });
        });
        app.post('/api/reviews/:id/like', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const rev = ext.reviews.find((r) => r.id === req.params.id);
            if (!rev) {
                res.status(404).json({ error: 'Review not found.' });
                return;
            }
            if (rev.likes.includes(user.id))
                rev.likes = rev.likes.filter((i) => i !== user.id);
            else
                rev.likes.push(user.id);
            saveExt();
            res.json({ review: rev });
        });
        app.post('/api/reviews/:id/report', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const rev = ext.reviews.find((r) => r.id === req.params.id);
            if (!rev) {
                res.status(404).json({ error: 'Review not found.' });
                return;
            }
            if (!rev.reportedBy.includes(user.id))
                rev.reportedBy.push(user.id);
            ext.reports.unshift({
                id: crypto.randomUUID(),
                caseNumber: nextCaseNumber(),
                reporter: user.username,
                targetType: 'review',
                targetRef: `${rev.gameId} / ${rev.author}`,
                reason: typeof req.body?.reason === 'string' ? req.body.reason.slice(0, 200) : 'Inappropriate review',
                evidence: rev.content,
                priority: 'Medium',
                status: 'Open',
                assignedTo: autoAssignStaff(),
                createdAt: new Date().toISOString(),
            });
            saveExt();
            res.json({ ok: true });
        });
        // === TOURNAMENTS ===
        app.get('/api/tournaments', (_req, res) => {
            res.json({ tournaments: ext.tournaments });
        });
        app.post('/api/tournaments/:id/join', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const t = ext.tournaments.find((x) => x.id === req.params.id);
            if (!t || t.status !== 'Registration') {
                res.status(400).json({ error: 'Tournament registration is closed.' });
                return;
            }
            if (!t.participants.includes(user.username)) {
                t.participants.push(user.username);
                saveExt();
            }
            res.json({ tournament: t });
        });
        app.post('/api/admin/tournaments', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
            const gameTitle = typeof req.body?.gameTitle === 'string' ? req.body.gameTitle.trim().slice(0, 60) : '';
            const prizeCoins = Math.max(0, Math.min(10_000, Number(req.body?.prizeCoins) || 250));
            if (!title || !gameTitle) {
                res.status(400).json({ error: 'Title and game are required.' });
                return;
            }
            const t = {
                id: crypto.randomUUID(),
                title,
                gameTitle,
                status: 'Registration',
                startsAt: typeof req.body?.startsAt === 'string' ? req.body.startsAt : new Date(Date.now() + 86_400_000).toISOString(),
                prizeCoins,
                participants: [],
                matches: [],
                champion: null,
                createdBy: actor.username,
            };
            ext.tournaments.unshift(t);
            deps.recordModLog(actor.username, 'tournament_created', title, `${gameTitle} · ${prizeCoins} RC prize`);
            for (const u of deps.getUsers()) {
                pushNotification(u.id, 'announcement', `New Tournament: ${title}`, `${gameTitle} · ${prizeCoins} RushCoins prize pool. Sign up now!`);
            }
            saveExt();
            res.json({ tournament: t });
        });
        app.post('/api/admin/tournaments/:id/start', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const t = ext.tournaments.find((x) => x.id === req.params.id);
            if (!t) {
                res.status(404).json({ error: 'Tournament not found.' });
                return;
            }
            const shuffled = [...t.participants];
            t.matches = [];
            for (let i = 0; i < shuffled.length; i += 2) {
                t.matches.push({
                    id: crypto.randomUUID(),
                    round: 1,
                    playerA: shuffled[i] || null,
                    playerB: shuffled[i + 1] || 'BYE',
                    winner: shuffled[i + 1] ? null : shuffled[i] || null,
                });
            }
            t.status = 'Active';
            for (const name of t.participants) {
                const u = deps.getUsers().find((x) => x.usernameLower === String(name).toLowerCase());
                if (u) {
                    pushNotification(u.id, 'announcement', `Tournament Started: ${t.title}`, 'Matches are live! Check the Community tab.');
                }
            }
            saveExt();
            res.json({ tournament: t });
        });
        app.post('/api/admin/tournaments/:id/winner', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const t = ext.tournaments.find((x) => x.id === req.params.id);
            const winnerName = typeof req.body?.winner === 'string' ? req.body.winner.trim() : '';
            if (!t || !winnerName) {
                res.status(400).json({ error: 'Tournament and winner name required.' });
                return;
            }
            t.champion = winnerName;
            t.status = 'Completed';
            const u = deps.getUsers().find((x) => x.usernameLower === winnerName.toLowerCase());
            if (u) {
                awardCoins(u, t.prizeCoins, `Won tournament: ${t.title}`, actor.username);
                pushNotification(u.id, 'economy', `Tournament Winner: +${t.prizeCoins} RC`, `Congratulations on winning ${t.title}!`);
                grantBadge(u.id, 'champ');
            }
            deps.recordModLog(actor.username, 'tournament_winner', t.title, winnerName);
            saveExt();
            res.json({ tournament: t });
        });
        // === SUPPORT TICKETS & STAFF APPLICATIONS ===
        app.get('/api/tickets/categories', (_req, res) => {
            res.json({ categories: TICKET_CATEGORIES });
        });
        app.get('/api/tickets/mine', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const mine = ext.tickets
                .filter((t) => t.creatorId === user.id)
                .map((t) => ({ ...t, messages: t.messages.filter((m) => !m.internal) }));
            res.json({ tickets: mine });
        });
        app.post('/api/tickets', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const rawCat = typeof req.body?.category === 'string' ? req.body.category : 'General Support';
            const category = (TICKET_CATEGORIES.includes(rawCat)
                ? rawCat
                : 'General Support');
            const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 120) : '';
            const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
            const priority = (['Low', 'Normal', 'High', 'Urgent'].includes(req.body?.priority)
                ? req.body.priority
                : 'Normal');
            if (!subject || !message) {
                res.status(400).json({ error: 'Subject and description are required.' });
                return;
            }
            const assigned = autoAssignStaff();
            const now = new Date().toISOString();
            const ticket = {
                id: crypto.randomUUID(),
                ticketCode: nextTicketCode(),
                category,
                subject,
                creator: user.username,
                creatorId: user.id,
                assignedTo: assigned,
                priority,
                status: 'Open',
                messages: [
                    {
                        id: crypto.randomUUID(),
                        author: user.username,
                        authorRole: user.role,
                        content: message,
                        internal: false,
                        createdAt: now,
                    },
                ],
                createdAt: now,
                updatedAt: now,
            };
            ext.tickets.unshift(ticket);
            logAutomation('Auto Ticket Assign', `${ticket.ticketCode} (${category}) assigned to ${assigned || 'queue'}.`);
            saveExt();
            res.json({ ticket });
        });
        app.post('/api/tickets/:id/reply', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ticket = ext.tickets.find((t) => t.id === req.params.id);
            if (!ticket) {
                res.status(404).json({ error: 'Ticket not found.' });
                return;
            }
            const isStaff = user.role === 'owner' || user.role === 'admin' || user.role === 'mod';
            if (!isStaff && ticket.creatorId !== user.id) {
                res.status(403).json({ error: 'Not authorized for this ticket.' });
                return;
            }
            const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 1500) : '';
            const internal = isStaff && Boolean(req.body?.internal);
            if (!content) {
                res.status(400).json({ error: 'Message required.' });
                return;
            }
            ticket.messages.push({
                id: crypto.randomUUID(),
                author: user.username,
                authorRole: user.role,
                content,
                internal,
                createdAt: new Date().toISOString(),
            });
            ticket.updatedAt = new Date().toISOString();
            if (!internal && isStaff && ticket.creatorId !== user.id) {
                pushNotification(ticket.creatorId, 'system', `Reply on ${ticket.ticketCode}`, `${user.username} replied to your support ticket.`);
            }
            saveExt();
            res.json({ ticket });
        });
        app.post('/api/tickets/:id/status', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const ticket = ext.tickets.find((t) => t.id === req.params.id);
            if (!ticket) {
                res.status(404).json({ error: 'Ticket not found.' });
                return;
            }
            const isStaff = user.role === 'owner' || user.role === 'admin' || user.role === 'mod';
            if (!isStaff && ticket.creatorId !== user.id) {
                res.status(403).json({ error: 'Not authorized.' });
                return;
            }
            const nextStatus = req.body?.status;
            if (['Open', 'In Progress', 'Waiting', 'Closed'].includes(nextStatus)) {
                ticket.status = nextStatus;
                ticket.updatedAt = new Date().toISOString();
            }
            if (isStaff && typeof req.body?.assignedTo === 'string')
                ticket.assignedTo = req.body.assignedTo || null;
            if (isStaff && ['Low', 'Normal', 'High', 'Urgent'].includes(req.body?.priority))
                ticket.priority = req.body.priority;
            saveExt();
            res.json({ ticket });
        });
        app.get('/api/admin/tickets', deps.requireAuth, deps.requireStaff, (_req, res) => {
            res.json({ tickets: ext.tickets });
        });
        // === USER REPORTS, WARNINGS & BAN APPEALS ===
        app.post('/api/reports', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : '';
            const targetRef = typeof req.body?.targetRef === 'string' ? req.body.targetRef.trim().slice(0, 120) : '';
            if (!reason || !targetRef) {
                res.status(400).json({ error: 'Target and reason are required.' });
                return;
            }
            const report = {
                id: crypto.randomUUID(),
                caseNumber: nextCaseNumber(),
                reporter: user.username,
                targetType: (['user', 'message', 'review', 'post'].includes(req.body?.targetType) ? req.body.targetType : 'user'),
                targetRef,
                reason,
                evidence: typeof req.body?.evidence === 'string' ? req.body.evidence.slice(0, 400) : '',
                priority: 'Medium',
                status: 'Open',
                assignedTo: autoAssignStaff(),
                createdAt: new Date().toISOString(),
            };
            ext.reports.unshift(report);
            saveExt();
            res.json({ report });
        });
        app.post('/api/appeals', (req, res) => {
            const username = typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 32) : '';
            const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 800) : '';
            if (!username || !reason) {
                res.status(400).json({ error: 'Username and appeal reason are required.' });
                return;
            }
            const appeal = {
                id: crypto.randomUUID(),
                caseNumber: nextCaseNumber(),
                username,
                reason,
                status: 'Pending',
                staffNote: '',
                createdAt: new Date().toISOString(),
            };
            ext.appeals.unshift(appeal);
            saveExt();
            res.json({ appeal });
        });
        // === STAFF APPLICATIONS ===
        app.post('/api/staff/apply', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const pending = ext.staffApplications.find((a) => a.userId === user.id && a.status === 'pending');
            if (pending) {
                res.status(400).json({ error: 'You already have a pending staff application.' });
                return;
            }
            const answers = typeof req.body?.answers === 'object' && req.body?.answers ? req.body.answers : {};
            const appItem = {
                id: crypto.randomUUID(),
                userId: user.id,
                username: user.username,
                answers,
                status: 'pending',
                createdAt: new Date().toISOString(),
            };
            ext.staffApplications.unshift(appItem);
            saveExt();
            res.status(201).json({ application: appItem });
        });
        app.get('/api/staff/applications/my', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const mine = ext.staffApplications.filter((a) => a.userId === user.id);
            res.json({ applications: mine });
        });
        app.get('/api/staff/applications', deps.requireAuth, deps.requireStaff, (_req, res) => {
            res.json({ applications: ext.staffApplications });
        });
        app.post('/api/staff/applications/:id/review', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const appItem = ext.staffApplications.find((a) => a.id === req.params.id);
            if (!appItem) {
                res.status(404).json({ error: 'Application not found.' });
                return;
            }
            const action = req.body?.action;
            if (action !== 'accept' && action !== 'deny') {
                res.status(400).json({ error: 'Action must be accept or deny.' });
                return;
            }
            appItem.status = action === 'accept' ? 'accepted' : 'denied';
            const targetUser = deps.getUsers().find((u) => u.id === appItem.userId);

            if (action === 'accept' && targetUser) {
                targetUser.role = 'mod';
                if (!targetUser.assignedTagIds.includes('mod')) {
                    targetUser.assignedTagIds.push('mod');
                }
                targetUser.activeTagId = 'mod';
                deps.saveState();
                deps.broadcastToUser(targetUser.id, { type: 'user:update', user: deps.toPublicUser(targetUser) });
                deps.sendDm('PixelRush', targetUser.username, 'Congratulations! Your staff application has been ACCEPTED. You have been promoted to Moderator!', { notify: false });
                pushNotification(targetUser.id, 'announcement', 'Staff Application Accepted!', 'Check your PixelRush DM — you have been promoted to Moderator.');
            } else if (action === 'deny' && targetUser) {
                deps.sendDm('PixelRush', targetUser.username, 'Your staff application has been reviewed and declined at this time. Thank you for your interest in PixelRush staff!', { notify: false });
                pushNotification(targetUser.id, 'announcement', 'Staff Application Update', 'Check your PixelRush DM for an update on your application.');
            }

            deps.recordModLog(actor.username, 'staff_app_reviewed', appItem.username, `${appItem.status} by ${actor.username}`);
            saveExt();
            res.json({ ok: true, applications: ext.staffApplications });
        });
        // === CUSTOM SOUNDBOARD SUBMISSIONS (with moderation) ===
        app.get('/api/soundboard/custom', (_req, res) => {
            res.json({ sounds: ext.customSounds.filter((s) => s.status === 'Approved') });
        });
        app.post('/api/soundboard/custom', deps.requireAuth, (req, res) => {
            const user = getUser(req);
            const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 32) : '';
            if (!label) {
                res.status(400).json({ error: 'Sound label is required.' });
                return;
            }
            const sub = {
                id: crypto.randomUUID(),
                label,
                category: typeof req.body?.category === 'string' ? req.body.category.slice(0, 20) : 'Viral',
                freqStart: Math.max(60, Math.min(2400, Number(req.body?.freqStart) || 440)),
                freqEnd: Math.max(40, Math.min(3000, Number(req.body?.freqEnd) || 880)),
                duration: Math.max(0.08, Math.min(1.5, Number(req.body?.duration) || 0.35)),
                wave: (['sine', 'square', 'sawtooth', 'triangle'].includes(req.body?.wave) ? req.body.wave : 'sine'),
                submittedBy: user.username,
                status: user.role === 'owner' || user.role === 'admin' ? 'Approved' : 'Pending',
                createdAt: new Date().toISOString(),
            };
            ext.customSounds.unshift(sub);
            saveExt();
            res.json({ sound: sub });
        });
        // === STAFF PANEL: FULL COMMAND DATA ===
        app.get('/api/admin/extended-overview', deps.requireAuth, deps.requireStaff, (_req, res) => {
            const users = deps.getUsers();
            const totalCoins = users.reduce((s, u) => s + getUserExt(u.id).rushCoins, 0);
            const totalXp = users.reduce((s, u) => s + getUserExt(u.id).xp, 0);
            res.json({
                stats: {
                    totalUsers: users.length,
                    onlineUsers: deps.getOnlineUserIds().size,
                    openTickets: ext.tickets.filter((t) => t.status !== 'Closed').length,
                    openReports: ext.reports.filter((r) => r.status === 'Open' || r.status === 'Investigating').length,
                    pendingAppeals: ext.appeals.filter((a) => a.status === 'Pending').length,
                    pendingSounds: ext.customSounds.filter((s) => s.status === 'Pending').length,
                    totalForumPosts: ext.forums.length,
                    totalReviews: ext.reviews.length,
                    totalCoins,
                    totalXp,
                    activeSessions: deps.getSessionCount(),
                    uptimeSeconds: Math.floor((Date.now() - ext.startedAt) / 1000),
                    memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
                    lastError: ext.lastError,
                },
                warnings: ext.warnings.slice(0, 60),
                reports: ext.reports.slice(0, 60),
                appeals: ext.appeals.slice(0, 50),
                tickets: ext.tickets.slice(0, 60),
                staffChat: ext.staffChat.slice(-100),
                staffRecords: ext.staffRecords.slice(0, 80),
                customRanks: ext.customRanks,
                promoCodes: ext.promoCodes,
                features: ext.features,
                bugs: ext.bugs,
                customSounds: ext.customSounds.slice(0, 40),
                backups: ext.backups,
                securityAlerts: ext.securityAlerts.slice(0, 50),
                permissionHistory: ext.permissionHistory.slice(0, 50),
                automationLog: ext.automationLog.slice(0, 40),
                tournaments: ext.tournaments,
            });
        });
        app.post('/api/admin/warn', deps.requireAuth, deps.requireStaff, (req, res) => {
            const actor = getUser(req);
            const targetId = typeof req.body?.userId === 'string' ? req.body.userId : '';
            const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 280) : '';
            const target = deps.getUsers().find((u) => u.id === targetId);
            if (!target || !reason) {
                res.status(400).json({ error: 'Target user and warning reason required.' });
                return;
            }
            const w = {
                id: crypto.randomUUID(),
                caseNumber: nextCaseNumber(),
                targetUserId: target.id,
                targetUsername: target.username,
                issuedBy: actor.username,
                reason,
                createdAt: new Date().toISOString(),
            };
            ext.warnings.unshift(w);
            getUserExt(target.id).warningsCount += 1;
            pushNotification(target.id, 'system', `Warning (${w.caseNumber})`, `Issued by ${actor.username}: ${reason}`);
            deps.recordModLog(actor.username, 'warning_issued', target.username, `${w.caseNumber}: ${reason}`);
            saveExt();
            res.json({ warning: w });
        });
        app.post('/api/admin/reports/:id', deps.requireAuth, deps.requireStaff, (req, res) => {
            const actor = getUser(req);
            const rep = ext.reports.find((r) => r.id === req.params.id);
            if (!rep) {
                res.status(404).json({ error: 'Report not found.' });
                return;
            }
            if (['Open', 'Investigating', 'Resolved', 'Dismissed'].includes(req.body?.status)) {
                rep.status = req.body.status;
            }
            if (['Low', 'Medium', 'High', 'Urgent'].includes(req.body?.priority)) {
                rep.priority = req.body.priority;
            }
            rep.assignedTo = actor.username;
            deps.recordModLog(actor.username, 'report_updated', rep.caseNumber, rep.status);
            saveExt();
            res.json({ report: rep });
        });
        app.post('/api/admin/appeals/:id', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const appItem = ext.appeals.find((a) => a.id === req.params.id);
            if (!appItem) {
                res.status(404).json({ error: 'Appeal not found.' });
                return;
            }
            if (['Pending', 'Approved', 'Denied'].includes(req.body?.status)) {
                appItem.status = req.body.status;
            }
            if (typeof req.body?.staffNote === 'string')
                appItem.staffNote = req.body.staffNote.slice(0, 300);
            deps.recordModLog(actor.username, 'appeal_reviewed', appItem.caseNumber, `${appItem.username}: ${appItem.status}`);
            saveExt();
            res.json({ appeal: appItem });
        });
        app.post('/api/admin/coins', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
            const delta = Math.max(-100_000, Math.min(100_000, Math.round(Number(req.body?.delta) || 0)));
            const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 120) : 'Staff adjustment';
            const target = deps.getUsers().find((u) => u.usernameLower === username);
            if (!target || delta === 0) {
                res.status(400).json({ error: 'Valid username and non-zero coin amount required.' });
                return;
            }
            awardCoins(target, delta, reason, actor.username);
            pushNotification(target.id, 'economy', delta > 0 ? `+${delta} RushCoins` : `${delta} RushCoins`, `${actor.username}: ${reason}`);
            deps.recordModLog(actor.username, 'coins_adjusted', target.username, `${delta > 0 ? '+' : ''}${delta} RC (${reason})`);
            saveExt();
            res.json({ ok: true, balance: getUserExt(target.id).rushCoins });
        });
        app.post('/api/admin/promos', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
            const coins = Math.max(10, Math.min(10_000, Math.round(Number(req.body?.coins) || 100)));
            const maxUses = Math.max(1, Math.min(10_000, Math.round(Number(req.body?.maxUses) || 50)));
            if (!code || ext.promoCodes.some((p) => p.code === code)) {
                res.status(400).json({ error: 'Unique promo code required.' });
                return;
            }
            const promo = {
                code,
                coins,
                maxUses,
                usedBy: [],
                active: true,
                createdBy: actor.username,
                createdAt: new Date().toISOString(),
            };
            ext.promoCodes.unshift(promo);
            deps.recordModLog(actor.username, 'promo_created', code, `${coins} RC · ${maxUses} max uses`);
            saveExt();
            res.json({ promo });
        });
        app.post('/api/admin/soundboard/custom/:id', deps.requireAuth, deps.requireStaff, (req, res) => {
            const s = ext.customSounds.find((x) => x.id === req.params.id);
            if (!s) {
                res.status(404).json({ error: 'Submission not found.' });
                return;
            }
            s.status = req.body?.status === 'Approved' ? 'Approved' : 'Rejected';
            saveExt();
            res.json({ sound: s });
        });
        app.post('/api/admin/staff-chat', deps.requireAuth, deps.requireStaff, (req, res) => {
            const actor = getUser(req);
            const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 800) : '';
            if (!content) {
                res.status(400).json({ error: 'Message required.' });
                return;
            }
            const msg = {
                id: crypto.randomUUID(),
                author: actor.username,
                role: actor.role,
                content,
                createdAt: new Date().toISOString(),
            };
            ext.staffChat.push(msg);
            if (ext.staffChat.length > 150)
                ext.staffChat = ext.staffChat.slice(-150);
            saveExt();
            res.json({ message: msg });
        });
        app.post('/api/admin/staff-records', deps.requireAuth, deps.requireStaff, (req, res) => {
            const actor = getUser(req);
            const kind = req.body?.kind;
            const validKinds = [
                'announcement', 'calendar', 'shift', 'leave', 'promotion',
                'training', 'meeting', 'task', 'review', 'award', 'disciplinary', 'forum',
            ];
            if (!validKinds.includes(kind)) {
                res.status(400).json({ error: 'Invalid staff record type.' });
                return;
            }
            const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
            const detail = typeof req.body?.detail === 'string' ? req.body.detail.trim().slice(0, 800) : '';
            if (!title) {
                res.status(400).json({ error: 'Title is required.' });
                return;
            }
            const rec = {
                id: crypto.randomUUID(),
                kind,
                title,
                detail,
                author: actor.username,
                assignee: typeof req.body?.assignee === 'string' ? req.body.assignee.slice(0, 40) : undefined,
                date: typeof req.body?.date === 'string' ? req.body.date.slice(0, 20) : undefined,
                status: typeof req.body?.status === 'string' ? req.body.status.slice(0, 30) : 'Open',
                createdAt: new Date().toISOString(),
            };
            ext.staffRecords.unshift(rec);
            saveExt();
            res.json({ record: rec });
        });
        app.post('/api/admin/bugs', deps.requireAuth, deps.requireStaff, (req, res) => {
            const actor = getUser(req);
            const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
            if (!title) {
                res.status(400).json({ error: 'Bug title required.' });
                return;
            }
            const bug = {
                id: crypto.randomUUID(),
                title,
                severity: (['Low', 'Medium', 'High', 'Critical'].includes(req.body?.severity) ? req.body.severity : 'Medium'),
                status: 'Open',
                reportedBy: actor.username,
                createdAt: new Date().toISOString(),
            };
            ext.bugs.unshift(bug);
            saveExt();
            res.json({ bug });
        });
        // === GAME MANAGER (updates public/games.json safely) ===
        const gamesJsonPath = path.resolve(path.dirname(deps.dataDir), 'public', 'games.json');
        app.post('/api/admin/games', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            const { title, category, description, controls, src } = req.body || {};
            const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 60) : '';
            const cleanSrc = typeof src === 'string' ? src.trim() : '';
            if (!cleanTitle || (!cleanSrc.startsWith('/games/') && !cleanSrc.startsWith('https://'))) {
                res.status(400).json({ error: 'Valid title and /games/... or https:// source required.' });
                return;
            }
            try {
                const current = JSON.parse(fs.readFileSync(gamesJsonPath, 'utf8'));
                const id = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `game-${Date.now()}`;
                const entry = {
                    id,
                    title: cleanTitle,
                    category: ['Arcade', 'Puzzle', 'Classic', 'Skill'].includes(category) ? category : 'Arcade',
                    description: typeof description === 'string' ? description.trim().slice(0, 240) : 'Added via Game Manager.',
                    controls: typeof controls === 'string' ? controls.trim().slice(0, 120) : 'Keyboard / Mouse',
                    iframe: `<iframe src="${cleanSrc}" title="${cleanTitle}" width="100%" height="100%" frameborder="0" allowfullscreen></iframe>`,
                    src: cleanSrc,
                    thumbnail: 'svg:dodge-arena',
                    accent: '#dc2626',
                    author: actor.username,
                    featured: false,
                };
                current.push(entry);
                fs.writeFileSync(gamesJsonPath, JSON.stringify(current, null, 2), 'utf8');
                deps.recordModLog(actor.username, 'game_added', cleanTitle, cleanSrc);
                res.json({ game: entry });
            }
            catch {
                res.status(500).json({ error: 'Could not update games.json.' });
            }
        });
        app.delete('/api/admin/games/:id', deps.requireAuth, deps.requireAdminOrOwner, (req, res) => {
            const actor = getUser(req);
            try {
                const current = JSON.parse(fs.readFileSync(gamesJsonPath, 'utf8'));
                const next = current.filter((g) => g.id !== req.params.id);
                if (next.length === current.length) {
                    res.status(404).json({ error: 'Game not found.' });
                    return;
                }
                fs.writeFileSync(gamesJsonPath, JSON.stringify(next, null, 2), 'utf8');
                deps.recordModLog(actor.username, 'game_removed', req.params.id);
                res.json({ ok: true });
            }
            catch {
                res.status(500).json({ error: 'Could not update games.json.' });
            }
        });
        // === OWNER-ONLY CONSOLE ROUTES ===
        app.patch('/api/owner/features', deps.requireAuth, requireOwner, (req, res) => {
            const actor = getUser(req);
            const patch = req.body?.features || {};
            for (const key of Object.keys(DEFAULT_FEATURES)) {
                if (typeof patch[key] === 'boolean')
                    ext.features[key] = patch[key];
            }
            deps.recordModLog(actor.username, 'features_updated', 'Site Settings', JSON.stringify(patch));
            deps.broadcastAll({ type: 'features:update', features: ext.features });
            saveExt();
            res.json({ features: ext.features });
        });
        app.post('/api/owner/ranks', deps.requireAuth, requireOwner, (req, res) => {
            const actor = getUser(req);
            const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 32) : '';
            const color = typeof req.body?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.color) ? req.body.color : '#f59e0b';
            const permissions = Array.isArray(req.body?.permissions)
                ? req.body.permissions.filter((p) => typeof p === 'string').slice(0, 20)
                : [];
            if (!name) {
                res.status(400).json({ error: 'Rank name required.' });
                return;
            }
            const rank = { id: crypto.randomUUID().slice(0, 8), name, color, permissions };
            ext.customRanks.push(rank);
            ext.permissionHistory.unshift({
                id: crypto.randomUUID(),
                actor: actor.username,
                target: name,
                detail: `Created rank with permissions: ${permissions.join(', ') || 'none'}`,
                createdAt: new Date().toISOString(),
            });
            saveExt();
            res.json({ rank, customRanks: ext.customRanks });
        });
        app.post('/api/owner/backup', deps.requireAuth, requireOwner, (req, res) => {
            const actor = getUser(req);
            const backup = createBackup(actor.username);
            deps.recordModLog(actor.username, 'backup_created', backup.filename, `${Math.round(backup.sizeBytes / 1024)} KB`);
            logAutomation('Backup Complete', `Manual snapshot saved: ${backup.filename}`);
            res.json({ backup, backups: ext.backups });
        });
        app.get('/api/owner/export', deps.requireAuth, requireOwner, (_req, res) => {
            res.setHeader('Content-Disposition', 'attachment; filename="pixelrush-analytics.json"');
            res.json({
                exportedAt: new Date().toISOString(),
                users: deps.getUsers().length,
                modLogs: deps.getModLogs(),
                tickets: ext.tickets.length,
                reports: ext.reports.length,
                forums: ext.forums.length,
                reviews: ext.reviews.length,
                transactions: ext.transactions.slice(0, 100),
            });
        });
        app.post('/api/owner/assign-department', deps.requireAuth, requireOwner, (req, res) => {
            const actor = getUser(req);
            const target = deps.getUsers().find((u) => u.id === req.body?.userId);
            if (!target) {
                res.status(404).json({ error: 'User not found.' });
                return;
            }
            const dept = typeof req.body?.department === 'string' ? req.body.department.slice(0, 40) : null;
            getUserExt(target.id).department = dept;
            ext.permissionHistory.unshift({
                id: crypto.randomUUID(),
                actor: actor.username,
                target: target.username,
                detail: `Department set to ${dept || 'None'}`,
                createdAt: new Date().toISOString(),
            });
            saveExt();
            res.json({ ok: true });
        });
    }
    return {
        registerRoutes,
        enrichPublicUser,
        recordLogin,
        onUserSignup,
        checkChatSpam,
        getFeatures: () => ext.features,
        pushNotification,
    };
}
