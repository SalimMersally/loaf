// What the cat says in its speech bubble: a little encouragement for someone
// studying or working, and some cat sounds.

export const NOTES: readonly string[] = [
  // Encouragement
  "You've got this!",
  'One step at a time.',
  'Small progress is still progress.',
  "Keep going, you're doing great.",
  'Proud of you 🐾',
  'Take a deep breath.',
  'Drink some water 💧',
  'Time to stretch a little?',
  'Look away from the screen for a moment.',
  'Have you eaten something?',
  'Done is better than perfect.',
  'Mistakes are how we learn.',
  'You can do hard things.',
  'Almost there!',
  'Future you says thank you.',
  'Rest is part of the work.',
  "You're smarter than you think.",
  'Slow and steady.',
  'I believe in you.',
  'Good job today!',
  // Cat sounds
  'meow',
  'mrrp?',
  'prrrr…',
  'mew!',
  '*purrs*',
  'mrow.',
  '…meow?',
];

/** A random note, never the same as `previous`. */
export function pickNote(
  previous: string | undefined,
  random: () => number = Math.random,
): string {
  const choices = NOTES.filter((note) => note !== previous);
  return choices[Math.floor(random() * choices.length)];
}
