import Stripe from 'stripe';
import { config } from './config';

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  if (!config.stripeKey) return null;
  client ??= new Stripe(config.stripeKey);
  return client;
}
