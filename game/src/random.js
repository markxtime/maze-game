// Seeded randomness: every depth is generated from a seed, so a run is
// reproducible and the screenshot staging can pose exact moments.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(min, max) { return min + this.next() * (max - min); },
    int(min, maxInclusive) { return min + Math.floor(this.next() * (maxInclusive - min + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Small deterministic hash for per-tile decoration (cracks, pebbles, moss).
export function tileHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
