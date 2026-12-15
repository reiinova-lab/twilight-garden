// A tiny seeded PRNG (mulberry32): the same seed always draws the same
// scene, so a screenshot taken with ?seed=1 is the game everyone else sees.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A random number in [min, max) from a seeded generator.
export function between(random, min, max) {
  return min + random() * (max - min);
}
