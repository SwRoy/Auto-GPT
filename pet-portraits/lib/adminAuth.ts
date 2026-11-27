import { config } from './config';

// Admin is open in development, and requires ADMIN_TOKEN in production.
export function isAdmin(token: string | null | undefined): boolean {
  if (config.adminToken) return !!token && token === config.adminToken;
  return process.env.NODE_ENV !== 'production';
}
