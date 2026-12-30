import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export interface CacheEntry<T> {
  storedAt: number;
  expiresAt: number;
  data: T;
}

export interface CachedResult<T> {
  data: T;
  source: "live" | "cache" | "stale";
  fetchedAt: string;
}

interface TransientErrorLike {
  status?: number;
  transient?: boolean;
}

const MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;
const memory = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<CachedResult<unknown>>>();

function cacheDirectory(): string {
  if (process.env.GENRANK_CACHE_DIR) return process.env.GENRANK_CACHE_DIR;
  if (process.env.VERCEL) return "/tmp/ai-report-card-cache";
  return path.join(process.cwd(), ".cache-genrank");
}

function fileFor(key: string): string {
  const digest = createHash("sha256").update(key).digest("hex");
  return path.join(cacheDirectory(), `${digest}.json`);
}

async function readDisk<T>(key: string): Promise<CacheEntry<T> | null> {
  try {
    const raw = await readFile(fileFor(key), "utf8");
    const parsed = JSON.parse(raw) as CacheEntry<T> & { key?: string };
    if (!parsed || typeof parsed.storedAt !== "number" || typeof parsed.expiresAt !== "number") {
      return null;
    }
    return { storedAt: parsed.storedAt, expiresAt: parsed.expiresAt, data: parsed.data };
  } catch {
    return null;
  }
}

async function writeDisk<T>(key: string, entry: CacheEntry<T>): Promise<void> {
  if (process.env.GENRANK_CACHE_DISABLED === "1") return;
  try {
    const dir = cacheDirectory();
    await mkdir(dir, { recursive: true });
    const target = fileFor(key);
    const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temp, JSON.stringify({ key, ...entry }), "utf8");
    await rename(temp, target);
  } catch {
    // A read-only or unavailable filesystem must never break the request.
  }
}

export function isTransientError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as TransientErrorLike;
  if (e.transient) return true;
  return typeof e.status === "number" && [429, 500, 502, 503, 504].includes(e.status);
}

async function readEntry<T>(key: string): Promise<CacheEntry<T> | null> {
  const hit = memory.get(key) as CacheEntry<T> | undefined;
  if (hit) return hit;
  const disk = await readDisk<T>(key);
  if (disk) memory.set(key, disk);
  return disk;
}

async function runFetch<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
): Promise<CachedResult<T>> {
  const cached = await readEntry<T>(key);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return {
      data: cached.data,
      source: "cache",
      fetchedAt: new Date(cached.storedAt).toISOString(),
    };
  }

  try {
    const data = await fetcher();
    const entry: CacheEntry<T> = { storedAt: Date.now(), expiresAt: Date.now() + ttlMs, data };
    memory.set(key, entry);
    await writeDisk(key, entry);
    return { data, source: "live", fetchedAt: new Date(entry.storedAt).toISOString() };
  } catch (error) {
    if (cached && isTransientError(error) && now - cached.storedAt < MAX_STALE_MS) {
      return {
        data: cached.data,
        source: "stale",
        fetchedAt: new Date(cached.storedAt).toISOString(),
      };
    }
    throw error;
  }
}

/**
 * Memory + file cache in front of a GET fetcher. Serves the last good answer
 * when GenRank answers 429/503 (or the network drops), and coalesces identical
 * in-flight requests so a burst does not spend extra API quota.
 */
export function cached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
): Promise<CachedResult<T>> {
  const pending = inflight.get(key) as Promise<CachedResult<T>> | undefined;
  if (pending) return pending;

  const promise = runFetch(key, ttlMs, fetcher).finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, promise as Promise<CachedResult<unknown>>);
  return promise;
}

/** Test helper: drop in-process entries (disk entries are left untouched). */
export function clearMemoryCache(): void {
  memory.clear();
  inflight.clear();
}
