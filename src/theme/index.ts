// Poste design tokens — see SPEC.md §8 "Art direction"
import { Platform } from 'react-native';

export const colors = {
  paper: '#F4EDE1',      // aged cream background
  paperDark: '#EAE0CE',  // slightly deeper paper, for cards
  ink: '#2B2620',        // warm near-black
  inkFaded: '#5A5248',
  postalRed: '#B23A2E',
  postalBlue: '#2E4B7A',
  stampGold: '#C9A227',
  muted: '#8A8175',      // cancelled / disabled
  line: '#D8CDBA',       // hairline rules
} as const;

// Typewriter face for letter bodies, grotesque for UI chrome.
// System stacks for now; OFL webfonts (e.g. Courier Prime, Oswald) come in Phase 1 polish.
export const fonts = {
  typewriter: Platform.select({
    web: '"Courier Prime", "Courier New", Courier, monospace',
    default: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  }) as string,
  chrome: Platform.select({
    web: '"Helvetica Neue", Arial, sans-serif',
    default: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif',
  }) as string,
};

export const spacing = (n: number) => n * 8;
