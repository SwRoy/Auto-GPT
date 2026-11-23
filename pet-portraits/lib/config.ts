// Which integrations are live. Anything missing runs in a labelled mock mode so the flow still works end to end.
export const config = {
  baseUrl: process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000',
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_IMAGE_MODEL ?? 'gemini-2.5-flash-image',
  stripeKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  printfulKey: process.env.PRINTFUL_API_KEY ?? '',
  printfulConfirm: process.env.PRINTFUL_CONFIRM_ORDERS === 'true', // false = create drafts only
  // Printful variant ids for each SKU, e.g. {"memorial-canvas-11x14": 12345}. Look these up in the Printful catalog.
  printfulVariants: JSON.parse(process.env.PRINTFUL_VARIANTS ?? '{}') as Record<string, number>,
  adminToken: process.env.ADMIN_TOKEN ?? '',
  dataDir: process.env.DATA_DIR ?? '.data',
};

export function integrationStatus() {
  return {
    gemini: config.geminiKey ? 'live' : 'mock',
    stripe: config.stripeKey ? 'live' : 'mock',
    stripeWebhook: config.stripeWebhookSecret ? 'live' : 'missing',
    printful: config.printfulKey ? (config.printfulConfirm ? 'live' : 'draft') : 'mock',
    printfulVariants: Object.keys(config.printfulVariants).length,
    publicUrl: config.baseUrl.startsWith('https://') ? 'set' : 'localhost (Printful cannot fetch print files)',
  } as const;
}
