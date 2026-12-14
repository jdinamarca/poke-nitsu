import { describe, expect, it, vi } from "vitest";
import { createTcgdexClient } from "@/catalog/tcgdex/client";
import fixture from "./fixtures/tcgdex.json";

const card = fixture["en/cards/swsh7-125"];
const json = (body: unknown, status = 200) => Response.json(body, { status });

const clientWith = (fetch: typeof globalThis.fetch, concurrency?: number) =>
  createTcgdexClient({ fetch, retryDelayMs: 0, retries: 2, concurrency });

describe("cliente de TCGdex", () => {
  it("devuelve la carta validada", async () => {
    const fetch = vi.fn(async () => json(card));
    expect(await clientWith(fetch).card("en", "swsh7-125")).toMatchObject({ id: "swsh7-125" });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.tcgdex.net/v2/en/cards/swsh7-125",
      expect.anything(),
    );
  });

  it("trata el 404 como inexistente, sin reintentar", async () => {
    const fetch = vi.fn(async () => json({}, 404));
    expect(await clientWith(fetch).card("ko", "swsh7-125")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reintenta los fallos temporales", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new Error("sin red"))
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json(card));
    expect(await clientWith(fetch).card("en", "swsh7-125")).not.toBeNull();
  });

  it("aborta con la causa al agotar los reintentos", async () => {
    const fetch = vi.fn(async () => json({}, 503));
    await expect(clientWith(fetch).card("en", "x")).rejects.toThrow(/en\/cards\/x: HTTP 503/);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("no reintenta un error del cliente", async () => {
    const fetch = vi.fn(async () => json({}, 400));
    await expect(clientWith(fetch).card("en", "x")).rejects.toThrow(/HTTP 400/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rechaza una respuesta con otra forma", async () => {
    const fetch = vi.fn(async () => json({ id: "x" }));
    await expect(clientWith(fetch).card("en", "x")).rejects.toThrow(/respuesta inesperada/);
  });

  it("respeta el límite de concurrencia", async () => {
    let active = 0;
    let peak = 0;
    const fetch = vi.fn(async () => {
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      return json(card);
    });
    const client = clientWith(fetch, 3);
    await Promise.all(Array.from({ length: 12 }, (_, i) => client.card("en", `${i}`)));
    expect(peak).toBe(3);
    expect(fetch).toHaveBeenCalledTimes(12);
  });
});
