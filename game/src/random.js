// MAGNETSPAN — seeded random numbers so every screenshot scene and
// every load test replays exactly the same way from the same seed.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function seededNext() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function seededRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function seededPick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function shuffleSeeded(rng, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
