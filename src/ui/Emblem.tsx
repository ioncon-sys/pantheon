import type { GodId } from '../config/game';

/** Line emblems for each god, drawn on a 32 x 32 grid with a 1.5 px stroke. Colour comes from `currentColor`. */
const PATHS: Record<GodId, string> = {
  // Winged sandal
  hermes:
    'M10 26h13c3 0 5.3-1.1 6-3.3l-5-1.3-4.4-2.7-1.2-4.2h-4.6L10 26z M13.6 17.5C9 17.6 4.6 15 2.5 9.5c3.6.2 7.4.5 11.5 1.6 M4.2 13c3 .3 6.2.9 9.6 2 M3 9.5c2.5-2.5 6-3.7 10-3.2 1.4.2 2.3 1.3 2.2 2.7 M12 22h6',
  // Sun
  apollo:
    'M16 10.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z M16 2.5v4 M16 25.5v4 M2.5 16h4 M25.5 16h4 M6.5 6.5l2.8 2.8 M22.7 22.7l2.8 2.8 M6.5 25.5l2.8-2.8 M22.7 9.3l2.8-2.8',
  // Corinthian helmet with a transverse crest
  ares: 'M8.5 28V15.5a7.5 7.5 0 0 1 15 0V28 M13.5 28v-7.5h-2.5v-4h10v4h-2.5V28 M9 9.5c2-4 4.4-6 7-6s5 2 7 6',
  // Anvil
  hephaestus: 'M4 10h18.5c3 0 5-1.2 5.5-3.5v6c-2.6 1.6-5 2.5-7.5 2.8L19 20.5h3.5V25h-13v-4.5H13l-1.5-5.2C7.6 14.6 4.8 12.9 4 10z',
  // Grapes and a vine leaf
  dionysus:
    'M11 11.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M16.5 11.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M22 11.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M13.8 16.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M19.2 16.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M16.5 21.6a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z M16.5 11.2V4.5 M16.5 7c2-2.6 5.5-3.3 8.5-1.5-2 2.6-5.4 3.2-8.5 1.5z',
  // Trident
  poseidon: 'M16 29.5V4 M8.5 5v5a7.5 7.5 0 0 0 15 0V5 M6.8 7.5 8.5 3.5l1.7 4 M14.3 6.5 16 2.5l1.7 4 M21.8 7.5l1.7-4 1.7 4 M13 23.5h6',
  // Bident
  hades: 'M16 29.5V13 M10.5 5.5v4a5.5 5.5 0 0 0 11 0v-4 M8.8 8l1.7-4.5 1.7 4.5 M19.8 8l1.7-4.5 1.7 4.5 M13 22.5h6 M13 26h6',
  // Thunderbolt
  zeus: 'M18.5 2.5 8 17.5h7l-2.5 12L24 13h-7.5l2-10.5z',
};

interface Props {
  god: GodId;
  size?: number;
  title?: string;
}

export function Emblem({ god, size = 32, title }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d={PATHS[god]} />
    </svg>
  );
}
