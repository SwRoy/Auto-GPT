import { config } from './config';

export interface ImageIn { mime: string; data: Buffer; }
export interface ImageOut { mime: string; data: Buffer; mock: boolean; }

// Calls the Gemini image model with reference photos. Without a key, returns a labelled SVG placeholder.
export async function generatePortrait(prompt: string, refs: ImageIn[], label: string): Promise<ImageOut> {
  if (!config.geminiKey) return mockPortrait(label);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  const body = {
    contents: [{ parts: [{ text: prompt }, ...refs.map((r) => ({ inline_data: { mime_type: r.mime, data: r.data.toString('base64') } }))] }],
    generationConfig: { responseModalities: ['IMAGE'] },
  };
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': config.geminiKey }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as any;
  const parts: any[] = json?.candidates?.[0]?.content?.parts ?? [];
  const img = parts.find((p) => p.inlineData || p.inline_data);
  const inline = img?.inlineData ?? img?.inline_data;
  if (!inline?.data) throw new Error('Gemini returned no image (possibly blocked by safety filters)');
  return { mime: inline.mimeType ?? inline.mime_type ?? 'image/png', data: Buffer.from(inline.data, 'base64'), mock: false };
}

function mockPortrait(label: string): ImageOut {
  const safe = label.replace(/[^\w ,.'-]/g, '').slice(0, 40);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1400" viewBox="0 0 1100 1400">
<rect width="1100" height="1400" fill="#f4efe6"/><circle cx="550" cy="600" r="300" fill="#d9c7a7"/>
<text x="550" y="1100" font-family="Georgia" font-size="56" text-anchor="middle" fill="#5a4a36">${safe}</text>
<text x="550" y="1180" font-family="Arial" font-size="32" text-anchor="middle" fill="#9a8a70">MOCK PREVIEW: set GEMINI_API_KEY</text></svg>`;
  return { mime: 'image/svg+xml', data: Buffer.from(svg), mock: true };
}
