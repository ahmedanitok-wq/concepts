// Small helpers and the numbers everybody shares.
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mod = (v, n) => ((v % n) + n) % n;
export const ease = t => (t = clamp(t, 0, 1), t * t * t * (t * (6 * t - 15) + 10));   // no kink at either end
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const M = { vw: 0, vh: 0, u: 1, tall: false, hero: 0, limit: 1, top: {}, ring: 0, words: 0, wide: 1 };   // measured sizes, px
export const state = { t: 0, s: 0, alpha: 0, pose: null, turn: { a: 0, v: 0, home: 0 }, freeze: false };
