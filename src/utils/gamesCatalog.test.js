import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIframeMarkup, extractIframeSrc, filterGames, formatExportJson, normalizeLoadedCatalog, pushRecentId, slugifyId, toggleFavoriteId, validateGameUrl, validateNewGame, } from './gamesCatalog.js';
const SAMPLE_GAMES = [
    {
        id: 'snake-classic',
        title: 'Snake Classic',
        category: 'Arcade',
        description: 'Collect apples on a grid.',
        controls: 'Arrow keys',
        iframe: '<iframe src="/games/snake.html" title="Snake Classic"></iframe>',
        src: '/games/snake.html',
        thumbnail: '/src/assets/images/cover_snake.jpg',
        accent: '#0F766E',
        author: 'PlayDock',
    },
    {
        id: 'slide-2048',
        title: '2048 Slide',
        category: 'Puzzle',
        description: 'Merge numbered tiles.',
        controls: 'Arrow keys',
        iframe: '<iframe src="/games/2048.html" title="2048 Slide"></iframe>',
        src: '/games/2048.html',
        thumbnail: '/src/assets/images/cover_2048.jpg',
        accent: '#D97706',
        author: 'PlayDock',
    },
    {
        id: 'sky-hopper',
        title: 'Sky Hopper',
        category: 'Skill',
        description: 'Fly a paper glider through gates.',
        controls: 'Space to flap',
        iframe: '<iframe src="/games/sky-hopper.html" title="Sky Hopper"></iframe>',
        src: '/games/sky-hopper.html',
        thumbnail: 'svg:sky-hopper',
        accent: '#0284C7',
        author: 'Originals',
    },
];
test('validateGameUrl accepts relative and https/http URLs and rejects unsafe schemes', () => {
    assert.deepEqual(validateGameUrl('/games/snake.html'), { ok: true, url: '/games/snake.html' });
    assert.deepEqual(validateGameUrl('https://example.com/play'), {
        ok: true,
        url: 'https://example.com/play',
    });
    assert.equal(validateGameUrl('javascript:alert(1)').ok, false);
    assert.equal(validateGameUrl('data:text/html,<h1>hi</h1>').ok, false);
    assert.equal(validateGameUrl('//evil.com/game').ok, false);
    assert.equal(validateGameUrl('').ok, false);
});
test('extractIframeSrc handles full iframe embed HTML and raw URLs', () => {
    const fromIframe = extractIframeSrc('<iframe src="/games/pong.html" width="100%" height="100%" allowfullscreen></iframe>');
    assert.deepEqual(fromIframe, { ok: true, src: '/games/pong.html' });
    const singleQuoted = extractIframeSrc("<iframe src='https://example.org/game'></iframe>");
    assert.deepEqual(singleQuoted, { ok: true, src: 'https://example.org/game' });
    const badIframe = extractIframeSrc('<iframe src="javascript:alert(1)"></iframe>');
    assert.equal(badIframe.ok, false);
    const missingSrc = extractIframeSrc('<iframe width="500"></iframe>');
    assert.equal(missingSrc.ok, false);
});
test('buildIframeMarkup escapes quotes and angle brackets', () => {
    const markup = buildIframeMarkup('Test "Game" <1>', '/games/test.html');
    assert.ok(markup.includes('title="Test &quot;Game&quot; &lt;1&gt;"'));
    assert.ok(markup.includes('src="/games/test.html"'));
});
test('slugifyId ensures unique ids', () => {
    const existing = new Set(['snake-classic', 'snake-classic-2']);
    assert.equal(slugifyId('Snake Classic!', existing), 'snake-classic-3');
});
test('validateNewGame returns explicit errors on invalid input and succeeds on valid input', () => {
    const invalid = validateNewGame({
        title: 'A',
        category: 'Arcade',
        description: '',
        controls: '',
        iframeInput: 'javascript:alert(1)',
    }, []);
    assert.equal(invalid.ok, false);
    if (!invalid.ok) {
        assert.ok(invalid.errors.title);
        assert.ok(invalid.errors.iframeInput);
    }
    const valid = validateNewGame({
        title: 'Retro Maze',
        category: 'Puzzle',
        description: 'Find the exit.',
        controls: 'WASD',
        iframeInput: '<iframe src="/games/snake.html" title="Retro Maze"></iframe>',
    }, ['snake-classic']);
    assert.equal(valid.ok, true);
    if (valid.ok) {
        assert.equal(valid.game.id, 'retro-maze');
        assert.equal(valid.game.src, '/games/snake.html');
        assert.equal(valid.game.isCustom, true);
    }
});
test('filterGames filters by section, category, query, and preserves recent order', () => {
    assert.deepEqual(filterGames(SAMPLE_GAMES, {
        section: 'all',
        category: 'Puzzle',
        query: '',
        favoriteIds: [],
        recentIds: [],
    }).map((g) => g.id), ['slide-2048']);
    assert.deepEqual(filterGames(SAMPLE_GAMES, {
        section: 'all',
        category: 'All',
        query: 'glider',
        favoriteIds: [],
        recentIds: [],
    }).map((g) => g.id), ['sky-hopper']);
    assert.deepEqual(filterGames(SAMPLE_GAMES, {
        section: 'recent',
        category: 'All',
        query: '',
        favoriteIds: [],
        recentIds: ['sky-hopper', 'snake-classic'],
    }).map((g) => g.id), ['sky-hopper', 'snake-classic']);
    assert.deepEqual(filterGames(SAMPLE_GAMES, {
        section: 'favorites',
        category: 'All',
        query: '',
        favoriteIds: ['slide-2048'],
        recentIds: [],
    }).map((g) => g.id), ['slide-2048']);
});
test('recent and favorite helpers deduplicate cleanly', () => {
    assert.deepEqual(pushRecentId(['a', 'b', 'c'], 'b'), ['b', 'a', 'c']);
    assert.deepEqual(toggleFavoriteId(['a'], 'b'), ['b', 'a']);
    assert.deepEqual(toggleFavoriteId(['b', 'a'], 'b'), ['a']);
});
test('normalizeLoadedCatalog drops unsafe entries and keeps valid iframe records', () => {
    const normalized = normalizeLoadedCatalog([
        {
            id: 'good',
            title: 'Good Game',
            category: 'Arcade',
            iframe: '<iframe src="/games/pong.html"></iframe>',
        },
        {
            id: 'bad',
            title: 'Bad Game',
            category: 'Arcade',
            src: 'javascript:alert(1)',
        },
    ]);
    assert.equal(normalized.length, 1);
    assert.equal(normalized[0].src, '/games/pong.html');
});
test('formatExportJson strips internal isCustom flag', () => {
    const parsed = JSON.parse(formatExportJson([{ ...SAMPLE_GAMES[0], isCustom: true }]));
    assert.equal(parsed[0].isCustom, undefined);
    assert.equal(parsed[0].iframe, SAMPLE_GAMES[0].iframe);
});
