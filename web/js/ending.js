// The end of Episode 1, shown a few seconds after the Code Breaker goes down: a white screen, then a red one.
// The red one is the same on every difficulty, and nothing comes after it (Charles, 12-16). Espresso has its own white screen.
const NOBODY = 'Nobody is at the front desk. Nobody is in the car park. The sun has not moved.';
const SHIFT = [
  'Four floors of bugs. One floor of meat hooks. One very tall man with a cleaver and a monitor for a face.',
  'You beat them all with kitchen appliances.',
  'The Glitches are squashed. Every Pop-up has been closed, unread. The Web Crawlers will never leap again. And under the building, a cracked screen shows one red dot, then nothing at all.',
  NOBODY
].join('\n\n');
const ESPRESSO = [
  'Four floors of bugs, double strength. One floor of meat hooks. One very tall man with a cleaver, a monitor for a face and a very bad attitude about both.',
  'You took it espresso: no milk, no sugar, no mercy. You beat them all with kitchen appliances.',
  'Every Glitch, every Pop-up, every pair of twins, twice over. The Code Breaker went down swinging, and you were still standing when the lights came up.',
  NOBODY
].join('\n\n');
export const whiteFor = diff => diff >= 2 ? ESPRESSO : SHIFT;

export const RED = {
  text: [
    'You wait for the day shift. Nobody comes.',
    'You walk the floors. The lights are on, the chairs are pushed in, and there is dust on every keyboard. Nobody has worked here for years.',
    'The front doors are locked. So is the loading dock. So is the roof.',
    'Slowly, it sinks in. You are trapped. There is no way out.'
  ].join('\n\n'),
  // types out on its own, after a pause
  last: 'Five floors down, with you completely unaware, a single cracked monitor lights up. Then comes the sound of an engine, winding up.'
};
