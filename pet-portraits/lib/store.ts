import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config';

// File-backed store for the MVP. Swap for S3/R2 + a database before real volume (see BLOCKERS.md).
const dir = (...p: string[]) => path.join(process.cwd(), config.dataDir, ...p);
const ID_RE = /^[a-f0-9]{24}$/;

export const newId = () => crypto.randomBytes(12).toString('hex');
export const isId = (id: string) => ID_RE.test(id);

export async function putFile(id: string, buf: Buffer, mime: string) {
  await fs.mkdir(dir('files'), { recursive: true });
  await fs.writeFile(dir('files', id), buf);
  await fs.writeFile(dir('files', `${id}.mime`), mime);
}

export async function getFile(id: string): Promise<{ buf: Buffer; mime: string } | null> {
  if (!isId(id)) return null;
  try {
    return { buf: await fs.readFile(dir('files', id)), mime: (await fs.readFile(dir('files', `${id}.mime`), 'utf8')).trim() };
  } catch {
    return null;
  }
}

export async function putRecord<T>(kind: string, id: string, rec: T) {
  await fs.mkdir(dir(kind), { recursive: true });
  await fs.writeFile(dir(kind, `${id}.json`), JSON.stringify(rec, null, 2));
}

export async function getRecord<T>(kind: string, id: string): Promise<T | null> {
  if (!isId(id) && !/^[A-Za-z0-9_-]{8,80}$/.test(id)) return null;
  try {
    return JSON.parse(await fs.readFile(dir(kind, `${id}.json`), 'utf8')) as T;
  } catch {
    return null;
  }
}

export async function listRecords<T>(kind: string): Promise<T[]> {
  try {
    const names = (await fs.readdir(dir(kind))).filter((n) => n.endsWith('.json'));
    return Promise.all(names.map(async (n) => JSON.parse(await fs.readFile(dir(kind, n), 'utf8')) as T));
  } catch {
    return [];
  }
}
