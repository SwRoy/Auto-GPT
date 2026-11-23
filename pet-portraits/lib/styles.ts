export interface Style { id: string; name: string; prompt: string; }

const SAFETY = 'Keep the animal\'s exact coat color, markings, eye color, ear shape and breed features from the reference photo. Do not add or remove animals. No text, no watermark.';

export const STYLES: Style[] = [
  { id: 'watercolor', name: 'Soft watercolor', prompt: 'A gentle watercolor portrait with soft washes and a warm, light background.' },
  { id: 'oil', name: 'Classic oil', prompt: 'A classic oil painting portrait with rich brushwork and a dark, warm background.' },
  { id: 'halo', name: 'Memorial halo', prompt: 'A serene portrait with a subtle soft golden glow behind the head and pale clouds, peaceful and dignified, not cartoonish.' },
  { id: 'line', name: 'Fine line', prompt: 'A clean, minimal fine-line illustration on a cream background.' },
];

export function buildPrompt(styleId: string, opts: { personAndPet?: boolean } = {}): string {
  const style = STYLES.find((s) => s.id === styleId) ?? STYLES[0];
  const subject = opts.personAndPet
    ? 'Combine the person and the pet from the separate reference photos into one natural portrait of them together.'
    : 'Create a portrait of the pet in the reference photo.';
  return `${subject} ${style.prompt} ${SAFETY}`;
}
