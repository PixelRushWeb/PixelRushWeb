import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearStaticSession,
  getStaticAuthStatus,
  isStaticToken,
  restoreStaticSession,
  staticAwardGameXp,
  staticBuyShopItem,
  staticClaimDaily,
  staticClaimOwner,
  staticEquipItem,
  staticGetLeaderboard,
  staticLogin,
  staticRedeemPromo,
  staticSignup,
  staticUpdateProfile,
} from './staticAuth.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('staticAuth: owner setup, login, signup, and session restore', async () => {
  const ls = createMemoryStorage();
  const ss = createMemoryStorage();

  const initialStatus = getStaticAuthStatus(ls);
  assert.equal(initialStatus.ownerSetupRequired, true);
  assert.equal(initialStatus.ownerUsername, 'CJ');

  // Trying to sign in as CJ before owner setup suggests owner-setup
  const beforeClaim = await staticLogin('CJ', 'secret123', ls, ss);
  assert.equal(beforeClaim.ok, false);
  assert.equal(beforeClaim.suggestMode, 'owner-setup');

  // Claim owner
  const claimed = await staticClaimOwner('ownerpass123', ls, ss);
  assert.equal(claimed.ok, true);
  assert.equal(isStaticToken(claimed.token), true);
  assert.equal(claimed.user.username, 'CJ');
  assert.equal(claimed.user.role, 'owner');
  assert.equal(claimed.user.vip, true);

  assert.equal(getStaticAuthStatus(ls).ownerSetupRequired, false);

  // Restore session
  const restored = restoreStaticSession(ls, ss);
  assert.equal(restored.user.username, 'CJ');
  assert.equal(restored.token, claimed.token);

  // Logout clears session
  clearStaticSession(ls, ss);
  assert.equal(restoreStaticSession(ls, ss), null);

  // Wrong password rejected
  const badLogin = await staticLogin('CJ', 'wrongpass', ls, ss);
  assert.equal(badLogin.ok, false);

  // Correct password succeeds (case-insensitive username)
  const goodLogin = await staticLogin('cj', 'ownerpass123', ls, ss);
  assert.equal(goodLogin.ok, true);
  assert.equal(goodLogin.user.role, 'owner');

  // Member signup + login
  const signedUp = await staticSignup('PlayerOne', 'pass1234', ls, ss);
  assert.equal(signedUp.ok, true);
  assert.equal(signedUp.user.role, 'member');
  assert.equal(signedUp.user.rushCoins, 50);

  const dup = await staticSignup('playerone', 'pass1234', ls, ss);
  assert.equal(dup.ok, false);
});

test('staticAuth: profile updates, XP, daily rewards, promo codes, and shop work locally', async () => {
  const ls = createMemoryStorage();
  const ss = createMemoryStorage();
  const res = await staticSignup('GamerFox', 'secret99', ls, ss);
  assert.equal(res.ok, true);
  const uid = res.user.id;

  const prof = staticUpdateProfile(uid, { bio: 'Retro player', pfpIcon: 'flame', pfpColor: '#10b981' }, ls);
  assert.equal(prof.ok, true);
  assert.equal(prof.user.bio, 'Retro player');
  assert.equal(prof.user.pfpIcon, 'flame');

  const xpRes = staticAwardGameXp(uid, ls);
  assert.equal(xpRes.awardedXp, 25);
  assert.equal(xpRes.user.gamesPlayed, 1);

  const daily = staticClaimDaily(uid, ls);
  assert.equal(daily.ok, true);
  assert.equal(daily.streak, 1);

  const promo = staticRedeemPromo(uid, 'xmas2026', ls);
  assert.equal(promo.ok, true);
  assert.equal(promo.coins, 150);

  const buy = staticBuyShopItem(uid, 'name-crimson', ls);
  assert.equal(buy.ok, true);
  assert.ok(buy.user.ownedItemIds.includes('name-crimson'));

  const equip = staticEquipItem(uid, 'nameColor', 'name-crimson', ls);
  assert.equal(equip.ok, true);
  assert.equal(equip.user.nameColor, 'name-crimson');

  const lb = staticGetLeaderboard(ls);
  assert.equal(lb.length, 1);
  assert.equal(lb[0].username, 'GamerFox');
});
