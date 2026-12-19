import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_THEME, SYNTH_SOUNDS, TWELVE_HOURS_MS, canAssignRole, formatRemainingDuration, isBanActive, isMaintenanceActive, isMuteActive, makeDmThreadKey, parseMusicEmbedUrl, sanitizeTheme, validatePassword, validateSoundboardMaxUrl, validateUsername, } from './pixelrushLogic.js';
test('makeDmThreadKey is order-independent and case-insensitive', () => {
    assert.equal(makeDmThreadKey('CJ', 'Alex'), makeDmThreadKey('alex', 'cj'));
});
test('validateUsername enforces length and safe characters', () => {
    assert.equal(validateUsername('CJ'), null);
    assert.equal(validateUsername('Pixel_King-99'), null);
    assert.ok(validateUsername('a'));
    assert.ok(validateUsername('bad name!'));
});
test('validatePassword enforces minimum length', () => {
    assert.equal(validatePassword('StrongPass!23'), null);
    assert.ok(validatePassword('123'));
});
test('validateSoundboardMaxUrl allows soundboardmax.com URLs and iframes and blocks others', () => {
    const direct = validateSoundboardMaxUrl('https://soundboardmax.com/sound/example');
    assert.equal(direct.ok, true);
    const fromEmbed = validateSoundboardMaxUrl('<iframe src="https://www.soundboardmax.com/embed/123" width="300" height="100"></iframe>');
    assert.equal(fromEmbed.ok, true);
    assert.equal(validateSoundboardMaxUrl('https://evil.example.com/sound').ok, false);
    assert.equal(validateSoundboardMaxUrl('javascript:alert(1)').ok, false);
});
test('sanitizeTheme keeps valid hex colors and falls back safely', () => {
    const clean = sanitizeTheme({ primary: '#123456', secondary: 'not-a-color' });
    assert.equal(clean.primary, '#123456');
    assert.equal(clean.secondary, DEFAULT_THEME.secondary);
});
test('isBanActive handles permanent, active 1h, and expired bans', () => {
    const now = 1_000_000;
    assert.deepEqual(isBanActive(true, null, now), { active: true, permanent: true, remainingMs: Infinity });
    assert.deepEqual(isBanActive(false, new Date(now + 30_000).toISOString(), now), {
        active: true,
        permanent: false,
        remainingMs: 30_000,
    });
    assert.deepEqual(isBanActive(false, new Date(now - 1000).toISOString(), now), {
        active: false,
        permanent: false,
        remainingMs: 0,
    });
    assert.deepEqual(isBanActive(false, null, now), { active: false, permanent: false, remainingMs: 0 });
});
test('isMuteActive handles indefinite, timed, and expired mutes', () => {
    const now = 2_000_000;
    assert.equal(isMuteActive(false, null, now).active, false);
    assert.deepEqual(isMuteActive(true, null, now), { active: true, permanent: true, remainingMs: Infinity });
    assert.equal(isMuteActive(true, new Date(now + 60_000).toISOString(), now).active, true);
    assert.equal(isMuteActive(true, new Date(now - 5000).toISOString(), now).active, false);
});
test('formatRemainingDuration formats minutes, hours, and permanent', () => {
    assert.equal(formatRemainingDuration(Infinity), 'Permanent');
    assert.equal(formatRemainingDuration(95_000), '01:35');
    assert.equal(formatRemainingDuration(3_665_000), '1h 01m 05s');
});
test('canAssignRole enforces owner/admin/mod hierarchy', () => {
    assert.equal(canAssignRole('owner', 'member', 'admin'), true);
    assert.equal(canAssignRole('owner', 'admin', 'member'), true);
    assert.equal(canAssignRole('owner', 'owner', 'member'), false);
    assert.equal(canAssignRole('admin', 'member', 'mod'), true);
    assert.equal(canAssignRole('admin', 'member', 'admin'), false);
    assert.equal(canAssignRole('admin', 'admin', 'member'), false);
    assert.equal(canAssignRole('mod', 'member', 'mod'), false);
});
test('isMaintenanceActive detects active, expired, and missing maintenance state', () => {
    const now = 5_000_000;
    assert.deepEqual(isMaintenanceActive(null, now), { active: false, remainingMs: 0 });
    assert.deepEqual(isMaintenanceActive({
        active: true,
        until: new Date(now + TWELVE_HOURS_MS).toISOString(),
        message: 'Big update',
        triggeredBy: 'CJ',
        triggeredAt: new Date(now).toISOString(),
    }, now), { active: true, remainingMs: TWELVE_HOURS_MS });
    assert.deepEqual(isMaintenanceActive({
        active: true,
        until: new Date(now - 5000).toISOString(),
        message: null,
        triggeredBy: 'CJ',
        triggeredAt: new Date(now - TWELVE_HOURS_MS).toISOString(),
    }, now), { active: false, remainingMs: 0 });
    assert.deepEqual(isMaintenanceActive({
        active: false,
        until: new Date(now + TWELVE_HOURS_MS).toISOString(),
        message: null,
        triggeredBy: 'CJ',
        triggeredAt: new Date(now).toISOString(),
    }, now), { active: false, remainingMs: 0 });
});
test('SYNTH_SOUNDS has 32 unique sound effects with unique hotkeys', () => {
    assert.equal(SYNTH_SOUNDS.length, 32);
    const ids = new Set(SYNTH_SOUNDS.map((s) => s.id));
    assert.equal(ids.size, 32);
    const hotkeys = SYNTH_SOUNDS.map((s) => s.hotkey).filter(Boolean);
    assert.equal(new Set(hotkeys).size, hotkeys.length);
    assert.ok(SYNTH_SOUNDS.some((s) => s.category === 'Viral'));
});
test('parseMusicEmbedUrl supports Spotify and YouTube Music URLs and blocks unsafe ones', () => {
    const sp = parseMusicEmbedUrl('https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn');
    assert.equal(sp.ok, true);
    if (sp.ok) {
        assert.equal(sp.source, 'spotify');
        assert.match(sp.embedUrl, /^https:\/\/open\.spotify\.com\/embed\/playlist\//);
    }
    const yt = parseMusicEmbedUrl('https://music.youtube.com/watch?v=jfKfPfyJRdk');
    assert.equal(yt.ok, true);
    if (yt.ok) {
        assert.equal(yt.source, 'youtube');
        assert.equal(yt.embedUrl, 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk');
    }
    const ytList = parseMusicEmbedUrl('https://music.youtube.com/playlist?list=PL1234567890');
    assert.equal(ytList.ok, true);
    if (ytList.ok) {
        assert.match(ytList.embedUrl, /videoseries\?list=PL1234567890$/);
    }
    assert.equal(parseMusicEmbedUrl('https://evil.example.com/song').ok, false);
    assert.equal(parseMusicEmbedUrl('javascript:alert(1)').ok, false);
});
test('DEFAULT_THEME uses Christmas Evergreen preset', async () => {
    assert.equal(DEFAULT_THEME.presetId, 'christmas-evergreen');
});
test('computeLevelFromXp and xpForLevel scale smoothly', async () => {
    const { computeLevelFromXp, xpForLevel } = await import('./pixelrushLogic.js');
    assert.equal(xpForLevel(1), 100);
    assert.equal(computeLevelFromXp(0).level, 1);
    assert.equal(computeLevelFromXp(100).level, 2);
    assert.equal(computeLevelFromXp(275).level, 3);
    assert.equal(computeLevelFromXp(150).currentLevelXp, 50);
});
test('checkSpamText catches repeated characters, caps, and link spam', async () => {
    const { checkSpamText } = await import('./pixelrushLogic.js');
    assert.equal(checkSpamText('GG everyone! Merry Christmas').flagged, false);
    assert.equal(checkSpamText('aaaaaaaaaaaaaaa').flagged, true);
    assert.equal(checkSpamText('STOP EVERYTHING RIGHT NOW PLEASE').flagged, true);
    assert.equal(checkSpamText('https://a.com https://b.com https://c.com').flagged, true);
});
test('SHOP_CATALOG and BADGE_CATALOG have unique IDs', async () => {
    const { SHOP_CATALOG, BADGE_CATALOG } = await import('./pixelrushLogic.js');
    assert.equal(new Set(SHOP_CATALOG.map((i) => i.id)).size, SHOP_CATALOG.length);
    assert.equal(new Set(BADGE_CATALOG.map((b) => b.id)).size, BADGE_CATALOG.length);
});
