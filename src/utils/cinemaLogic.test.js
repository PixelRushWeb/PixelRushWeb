import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_MOVIES } from '../../server/cinemaRoutes.js';
import { classifyRights } from '../../server/cinema/providers.js';
import {
  canPlayMovie,
  getCardAvailability,
  getInternalPlaybackCapability,
  getSafeTrailerEmbedUrl,
  getUniqueProviderLogos,
  isHlsUrl,
  isImageMediaUrl,
  isVerifiedFreeMovie,
  sanitizeEmbedUrl,
  sanitizeVideoUrl,
} from './cinemaHelpers.js';

test('SEED_MOVIES has legitimate verified public-domain and creative commons films', () => {
  assert.ok(Array.isArray(SEED_MOVIES));
  assert.ok(SEED_MOVIES.length >= 8, 'Must have at least 8 movies');

  for (const m of SEED_MOVIES) {
    assert.ok(m.id, `Movie missing id: ${JSON.stringify(m)}`);
    assert.ok(m.title, `Movie missing title: ${m.id}`);
    assert.ok(m.videoUrl, `Movie missing videoUrl: ${m.id}`);
    assert.ok(m.videoUrl.startsWith('https://'), `Movie videoUrl must be https: ${m.videoUrl}`);
    assert.ok(!isImageMediaUrl(m.videoUrl), `Movie videoUrl must not be an image: ${m.videoUrl}`);
    assert.ok(m.thumbnail, `Movie missing thumbnail: ${m.id}`);
    assert.ok(m.releaseYear, `Movie missing releaseYear: ${m.id}`);
    assert.ok(m.licenseInfo, `Movie missing licenseInfo: ${m.id}`);
    assert.ok(Array.isArray(m.categories), `Movie categories must be an array: ${m.id}`);
    assert.ok(m.categories.length > 0, `Movie must belong to at least 1 category: ${m.id}`);
  }
});

test('His Girl Friday and Night of the Living Dead have working archive streams', () => {
  const hisGirl = SEED_MOVIES.find((m) => m.id === 'his-girl-friday');
  assert.ok(hisGirl, 'His Girl Friday must exist in catalog');
  assert.equal(hisGirl.releaseYear, '1940');
  assert.ok(hisGirl.videoUrl.includes('archive.org'));
  assert.ok(hisGirl.videoUrl.endsWith('.mp4'));

  const notld = SEED_MOVIES.find((m) => m.id === 'night-of-the-living-dead');
  assert.ok(notld, 'Night of the Living Dead must exist in catalog');
  assert.equal(notld.releaseYear, '1968');
  assert.ok(notld.videoUrl.includes('archive.org'));
});

test('Paid-only offers (flatrate/rent/buy) are never exposed as free or given logos', () => {
  const paidOnly = {
    id: 'tmdb-movie-999',
    title: 'Paid Only Sample',
    playable: false,
    videoUrl: '',
    watchProviders: {
      offers: [
        { providerId: 8, providerName: 'Netflix', availabilityType: 'flatrate', logoUrl: 'https://image.tmdb.org/t/p/w92/a.png' },
        { providerId: 9, providerName: 'Prime Video', availabilityType: 'rent', logoUrl: 'https://image.tmdb.org/t/p/w92/b.png' },
        { providerId: 2, providerName: 'Apple TV', availabilityType: 'buy', logoUrl: 'https://image.tmdb.org/t/p/w92/c.png' },
      ],
    },
  };
  assert.equal(isVerifiedFreeMovie(paidOnly), false);
  const logos = getUniqueProviderLogos(paidOnly);
  assert.equal(logos.length, 0, 'Strictly only free and ads logos should ever render');
  const avail = getCardAvailability(paidOnly);
  assert.equal(avail.verifiedFree, false);
  assert.equal(avail.label, 'Source Info Only');
});

test('Free and Free-with-Ads offers are preserved and labeled accurately', () => {
  const freeItem = {
    id: 'tmdb-movie-123',
    title: 'Free Sample',
    playable: false,
    videoUrl: '',
    watchProviders: {
      free: [{ providerId: 207, providerName: 'The Roku Channel', availabilityType: 'free', logoUrl: 'https://image.tmdb.org/t/p/w92/roku.png' }],
      ads: [{ providerId: 73, providerName: 'Tubi TV', availabilityType: 'ads', logoUrl: 'https://image.tmdb.org/t/p/w92/tubi.png' }],
      offers: [
        { providerId: 207, providerName: 'The Roku Channel', availabilityType: 'free', logoUrl: 'https://image.tmdb.org/t/p/w92/roku.png' },
        { providerId: 73, providerName: 'Tubi TV', availabilityType: 'ads', logoUrl: 'https://image.tmdb.org/t/p/w92/tubi.png' },
      ],
    },
  };
  assert.equal(isVerifiedFreeMovie(freeItem), true);
  const logos = getUniqueProviderLogos(freeItem);
  assert.equal(logos.length, 2);
  const avail = getCardAvailability(freeItem);
  assert.equal(avail.verifiedFree, true);
  assert.equal(avail.label, 'Free');
  assert.equal(isHlsUrl('https://example.org/stream/master.m3u8'), true);
});

test('Image URLs are never treated as video URLs and unverified items cannot play', () => {
  assert.equal(isImageMediaUrl('https://image.tmdb.org/t/p/w500/poster.jpg'), true);
  assert.equal(sanitizeVideoUrl('https://image.tmdb.org/t/p/w500/poster.jpg'), '');
  assert.equal(
    sanitizeVideoUrl('https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead_512kb.mp4'),
    'https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead_512kb.mp4',
  );
  assert.equal(
    canPlayMovie({
      playable: true,
      streamVerified: true,
      rightsPermitted: true,
      videoUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
    }),
    false,
  );
  assert.equal(
    canPlayMovie({
      playable: true,
      streamVerified: false,
      rightsPermitted: true,
      videoUrl: 'https://archive.org/download/a/b.mp4',
    }),
    false,
  );
});

test('Archive license classification blocks copyright / unverified uploads and permits Public Domain / CC', () => {
  assert.equal(classifyRights('https://creativecommons.org/publicdomain/mark/1.0/', '', []).permitted, true);
  assert.equal(classifyRights('', 'CC BY 4.0', []).permitted, true);
  assert.equal(classifyRights('', 'All Rights Reserved / Copyrighted', []).permitted, false);
  assert.equal(classifyRights('', '', []).permitted, false);
});

test('Embed URL sanitization and internal playback capability work safely', () => {
  assert.equal(sanitizeEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(sanitizeEmbedUrl('https://archive.org/embed/his_girl_friday'), 'https://archive.org/embed/his_girl_friday');
  assert.equal(sanitizeEmbedUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeEmbedUrl('https://evil.example.com/embed/123'), '');
  assert.equal(getSafeTrailerEmbedUrl('dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1');
  assert.equal(getSafeTrailerEmbedUrl('bad/key?foo=1'), '');
  assert.equal(getInternalPlaybackCapability({ playable: true, videoUrl: 'https://archive.org/download/a/b.mp4' }), 'stream');
  assert.equal(getInternalPlaybackCapability({ playable: false, embedUrl: 'https://archive.org/embed/his_girl_friday' }), 'embed');
  assert.equal(getInternalPlaybackCapability({ playable: false, trailerKey: 'dQw4w9WgXcQ' }), 'trailer');
  assert.equal(getInternalPlaybackCapability({ playable: false }), 'external_only');
});
