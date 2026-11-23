// Product catalog. Every cost carries its provenance so the economics can be audited.
// "sourced" = quoted supplier/vendor price in the feasibility report. "estimate" = assumption to validate.

export type Supplier = 'printful' | 'gearlaunch' | 'digital';
export type Line = 'memorial' | 'person-pet' | 'tiles' | 'b2b';

export interface Sku {
  id: string;
  name: string;
  line: Line;
  priceCents: number; // estimate: all sale prices are assumptions to test
  landedCents: number; // product + US shipping, sourced unless noted
  landedSource: string;
  supplier: Supplier;
  printInches: [number, number] | null; // drives the minimum photo resolution
  maxPhotos: number;
  description: string;
}

// GearLaunch 8x8 magnetic tile: $6.65 base, $6.19 first-tile US shipping, $3.99 each extra (sourced).
export function tileSetLandedCents(tiles: number): number {
  if (tiles < 1) throw new Error('tile set needs at least one tile');
  return tiles * 665 + 619 + (tiles - 1) * 399;
}

export const SKUS: Sku[] = [
  {
    id: 'memorial-canvas-11x14',
    name: 'Memorial framed canvas, 11×14',
    line: 'memorial',
    priceCents: 9900,
    landedCents: 5024,
    landedSource: 'Printful framed canvas 11×14 delivered (sourced)',
    supplier: 'printful',
    printInches: [11, 14],
    maxPhotos: 3,
    description: 'A framed portrait of your companion with their name and dates. Free re-proof until it looks right.',
  },
  {
    id: 'memorial-canvas-ornament',
    name: 'Memorial canvas + ornament',
    line: 'memorial',
    priceCents: 11900,
    landedCents: 5024 + 773 + 70,
    landedSource: 'Printful canvas $50.24 + ornament $7.73 + $0.70 shipping (sourced)',
    supplier: 'printful',
    printInches: [11, 14],
    maxPhotos: 3,
    description: 'The framed memorial canvas with a matching keepsake ornament, shipped together.',
  },
  {
    id: 'person-pet-canvas-11x14',
    name: 'Person + pet framed canvas, 11×14',
    line: 'person-pet',
    priceCents: 8900,
    landedCents: 5024,
    landedSource: 'Printful framed canvas 11×14 delivered (sourced)',
    supplier: 'printful',
    printInches: [11, 14],
    maxPhotos: 2,
    description: 'You and your pet in one portrait, made from two separate photos. No group photo needed.',
  },
  {
    id: 'person-pet-digital',
    name: 'Person + pet digital portrait',
    line: 'person-pet',
    priceCents: 2400,
    landedCents: 0,
    landedSource: 'Digital delivery, no physical cost',
    supplier: 'digital',
    printInches: null,
    maxPhotos: 2,
    description: 'A high-resolution digital file you can print or share.',
  },
  {
    id: 'tiles-forever-home-6',
    name: 'Forever Home tile set (6 tiles)',
    line: 'tiles',
    priceCents: 12500,
    landedCents: tileSetLandedCents(6),
    landedSource: 'GearLaunch 6 × 8×8 tiles delivered (sourced)',
    supplier: 'gearlaunch',
    printInches: [8, 8],
    maxPhotos: 3,
    description: 'Adoption day to first birthday, told in six restickable 8×8 tiles.',
  },
  {
    id: 'tiles-rainbow-bridge-3',
    name: 'Rainbow Bridge memorial tiles (3 tiles)',
    line: 'tiles',
    priceCents: 7000,
    landedCents: tileSetLandedCents(3),
    landedSource: 'GearLaunch 3 × 8×8 tiles delivered (sourced)',
    supplier: 'gearlaunch',
    printInches: [8, 8],
    maxPhotos: 3,
    description: 'Portrait, name and dates, and a paw print across three tiles.',
  },
  {
    id: 'b2b-prepaid-8x10',
    name: 'Clinic prepaid code: framed canvas 8×10',
    line: 'b2b',
    priceCents: 5900,
    landedCents: 4224,
    landedSource: 'Printful framed canvas 8×10 delivered (sourced)',
    supplier: 'printful',
    printInches: [8, 10],
    maxPhotos: 3,
    description: 'Prepaid by your clinic. Redeem your code to create the portrait.',
  },
];

export const PUBLIC_SKUS = SKUS.filter((s) => s.line !== 'b2b');

export function getSku(id: string): Sku {
  const s = SKUS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown sku: ${id}`);
  return s;
}

export function formatUsd(cents: number): string {
  const v = Math.round(cents) / 100;
  return `${v < 0 ? '-' : ''}$${Math.abs(v).toFixed(2)}`;
}
