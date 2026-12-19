import { isStaticPagesHost, resolveAppUrl } from '../utils/assetUrl.js';

export async function fetchMusicLibrary() {
  if (!isStaticPagesHost()) {
    try {
      const res = await fetch('/api/music/library');
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        return await res.json();
      }
    } catch {
      // fall through to static seed
    }
  }
  const seedRes = await fetch(resolveAppUrl('/music-seed.json'));
  if (!seedRes.ok) throw new Error('Could not load PixelRush Music catalog.');
  return seedRes.json();
}

export async function fetchUserMusicState(token) {
  if (!token || isStaticPagesHost()) return null;
  const res = await fetch('/api/music/user-state', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function saveUserMusicState(token, state) {
  if (!token || isStaticPagesHost()) return null;
  const res = await fetch('/api/music/user-state', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(state),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function addAdminTrack(token, payload) {
  const res = await fetch('/api/music/admin/tracks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not add track.');
  return data.track;
}

export async function uploadAdminAudio(token, payload) {
  const res = await fetch('/api/music/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not upload audio file.');
  return data.track;
}

export async function updateAdminTrack(token, trackId, payload) {
  const res = await fetch(`/api/music/admin/tracks/${encodeURIComponent(trackId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not update track.');
  return data.track;
}

export async function deleteAdminTrack(token, trackId) {
  const res = await fetch(`/api/music/admin/tracks/${encodeURIComponent(trackId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not delete track.');
  }
  return true;
}

export async function checkStreamHealth(token, url) {
  const res = await fetch('/api/music/admin/check-stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ url }),
  });
  return res.json();
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  if (!Number.isFinite(s) || s === 0) return '0:00';
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}
