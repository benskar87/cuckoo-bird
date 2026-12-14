// Picks the bush that hides the bird. rng() returns [0, 1), like Math.random.

export function pickBirdBush(bushes, rng = Math.random) {
  if (bushes.length === 0) throw new Error('No bushes to hide the bird in');
  const index = Math.min(Math.floor(rng() * bushes.length), bushes.length - 1);
  return { ...bushes[index] };
}
