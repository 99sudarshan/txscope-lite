import "server-only";

const signatureResponseSchema = {
  async parse(response: Response): Promise<string[]> {
    const body: unknown = await response.json();
    if (!body || typeof body !== "object" || !("results" in body)) return [];
    const results = (body as { results: unknown }).results;
    if (!Array.isArray(results)) return [];
    return results.flatMap((entry) => {
      if (!entry || typeof entry !== "object" || !("text_signature" in entry))
        return [];
      const signature = (entry as { text_signature: unknown }).text_signature;
      return typeof signature === "string" ? [signature] : [];
    });
  },
};

export interface EvmSignatureLookup {
  resolve(selector: string): Promise<string | null>;
}

export class EvmSignatureResolver implements EvmSignatureLookup {
  private readonly cache = new Map<string, Promise<string | null>>();

  constructor(private readonly fetcher: typeof fetch = fetch) {}

  resolve(selector: string): Promise<string | null> {
    const cached = this.cache.get(selector);
    if (cached) return cached;
    const resolution = this.fetchSignature(selector);
    this.cache.set(selector, resolution);
    return resolution;
  }

  private async fetchSignature(selector: string): Promise<string | null> {
    try {
      const response = await this.fetcher(
        `https://www.4byte.directory/api/v1/signatures/?hex_signature=${encodeURIComponent(selector)}`,
        { signal: AbortSignal.timeout(5_000) },
      );
      if (!response.ok) return null;
      const candidates = [
        ...new Set(await signatureResponseSchema.parse(response)),
      ];
      return candidates.length === 1 ? candidates[0] : null;
    } catch {
      return null;
    }
  }
}
