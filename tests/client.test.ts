import { afterEach, describe, expect, it } from "vitest";
import { genrankGet } from "@/lib/genrank/client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("GenRank client limit headers", () => {
  it("stops before a second call when X-RateLimit-Remaining is 0", async () => {
    process.env.GENRANK_API_KEY = "test-key";
    let calls = 0;
    const reset = Math.floor(Date.now() / 1000) + 30;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "x-ratelimit-limit": "30",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(reset),
          "x-quota-limit": "1000",
          "x-quota-remaining": "900",
        },
      });
    }) as typeof fetch;

    const first = await genrankGet<{ ok: boolean }>("https://example.test/any");
    expect(first.limits.rateLimitRemaining).toBe(0);
    expect(first.limits.quotaRemaining).toBe(900);

    await expect(genrankGet("https://example.test/any")).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });
    expect(calls).toBe(1);
  });
});
