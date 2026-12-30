import { beforeEach, describe, expect, it } from "vitest";
import { cached, clearMemoryCache } from "@/lib/genrank/cache";

process.env.GENRANK_CACHE_DISABLED = "1";

describe("server response cache", () => {
  beforeEach(() => {
    clearMemoryCache();
  });

  it("serves a fresh cached value without calling the fetcher again", async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return { value: 42 };
    };
    const first = await cached("test:fresh", 60_000, fetcher);
    const second = await cached("test:fresh", 60_000, fetcher);
    expect(first.source).toBe("live");
    expect(second.source).toBe("cache");
    expect(second.data.value).toBe(42);
    expect(calls).toBe(1);
  });

  it("falls back to the last good value when GenRank answers 503", async () => {
    const first = await cached("test:stale", 0, async () => ({ value: "last-good" }));
    expect(first.source).toBe("live");

    const stale = await cached<{ value: string }>("test:stale", 0, async () => {
      const error = new Error("unavailable") as Error & { status: number; transient: boolean };
      error.status = 503;
      error.transient = true;
      throw error;
    });
    expect(stale.source).toBe("stale");
    expect(stale.data.value).toBe("last-good");
  });

  it("does not hide errors when no cached value exists", async () => {
    await expect(
      cached("test:none", 60_000, async () => {
        const error = new Error("rate limited") as Error & { status: number; transient: boolean };
        error.status = 429;
        error.transient = true;
        throw error;
      }),
    ).rejects.toMatchObject({ status: 429 });
  });

  it("rethrows 404 errors instead of serving stale data", async () => {
    const first = await cached("test:404", 0, async () => ({ value: 1 }));
    expect(first.source).toBe("live");
    await expect(
      cached("test:404", 0, async () => {
        const error = new Error("not found") as Error & { status: number; transient: boolean };
        error.status = 404;
        error.transient = false;
        throw error;
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
