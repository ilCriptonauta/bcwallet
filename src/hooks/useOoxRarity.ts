import { useEffect, useState } from 'react';

export interface OoxRarityInfo {
  rank: number;
  score?: number;
}

const OOX_API = 'https://api.oox.art';
const STORAGE_KEY = 'bcw_oox_rarity_v1';
const CHUNK_SIZE = 25;

// Module-level cache: identifier -> OoxRarityInfo | null (null = checked, no rank)
const rarityCache = new Map<string, OoxRarityInfo | null>();
const inFlightSingle = new Map<string, Promise<OoxRarityInfo | null>>();

if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: Record<string, OoxRarityInfo | null> = JSON.parse(raw);
      for (const [id, info] of Object.entries(parsed)) {
        rarityCache.set(id, info);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function persistCache() {
  if (typeof window === 'undefined') return;
  try {
    // Cap persisted entries to 1500 to keep localStorage lightweight
    const entries = Array.from(rarityCache.entries()).slice(-1500);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota errors
  }
}

function extractRarity(raw: {
  rank?: unknown;
  score?: unknown;
  rarities?: { openRarity?: { rank?: unknown; score?: unknown } };
}): OoxRarityInfo | null {
  const openRank = raw?.rarities?.openRarity?.rank ?? raw?.rank;
  const openScore = raw?.rarities?.openRarity?.score ?? raw?.score;
  if (typeof openRank === 'number' && Number.isFinite(openRank) && openRank > 0) {
    return {
      rank: Math.round(openRank),
      score: typeof openScore === 'number' && Number.isFinite(openScore) ? openScore : undefined,
    };
  }
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function getCachedOoxRarity(identifier?: string): OoxRarityInfo | null | undefined {
  if (!identifier) return undefined;
  return rarityCache.get(identifier);
}

export async function fetchOoxRaritySingle(identifier: string): Promise<OoxRarityInfo | null> {
  if (!identifier) return null;
  if (rarityCache.has(identifier)) {
    return rarityCache.get(identifier) ?? null;
  }

  const existing = inFlightSingle.get(identifier);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(`${OOX_API}/nfts/${encodeURIComponent(identifier)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      const info = extractRarity(data);
      rarityCache.set(identifier, info);
      persistCache();
      return info;
    } catch {
      return null;
    } finally {
      inFlightSingle.delete(identifier);
    }
  })();

  inFlightSingle.set(identifier, promise);
  return promise;
}

/**
 * Fetches OpenRarity ranks for a single NFT (used inside NftDetailModal).
 */
export function useOoxSingleRarity(identifier?: string) {
  const [rarity, setRarity] = useState<OoxRarityInfo | null>(() =>
    identifier && rarityCache.has(identifier) ? (rarityCache.get(identifier) ?? null) : null
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!identifier) {
      setRarity(null);
      setIsLoading(false);
      return;
    }

    if (rarityCache.has(identifier)) {
      setRarity(rarityCache.get(identifier) ?? null);
      setIsLoading(false);
      return;
    }

    let active = true;
    setRarity(null);
    setIsLoading(true);

    fetchOoxRaritySingle(identifier).then((info) => {
      if (active) {
        setRarity(info);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [identifier]);

  return { rarity, isLoading };
}

/**
 * Batch-fetches OpenRarity ranks from OOX when sorting by Rarest.
 * Respects OOX's 10 req/s rate limit with 350ms pacing and 429 retry.
 */
export function useOoxRarityBatch(identifiers: string[], enabled: boolean) {
  const [version, setVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const idsKey = enabled ? identifiers.join(',') : '';

  useEffect(() => {
    if (!enabled || identifiers.length === 0) {
      setIsLoading(false);
      return;
    }

    const missing = Array.from(new Set(identifiers)).filter((id) => !rarityCache.has(id));
    if (missing.length === 0) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    (async () => {
      try {
        for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
          if (cancelled) return;
          if (i > 0) await sleep(350);
          if (cancelled) return;

          const chunk = missing.slice(i, i + CHUNK_SIZE);
          let res: Response | null = null;

          for (let attempt = 0; attempt < 3; attempt++) {
            res = await fetch(
              `${OOX_API}/nfts?identifiers=${encodeURIComponent(chunk.join(','))}&size=${chunk.length}`,
              { headers: { Accept: 'application/json' } }
            );
            if (res.status === 429 && attempt < 2) {
              await sleep(1200 * (attempt + 1));
              continue;
            }
            break;
          }

          if (res && res.ok) {
            const items = await res.json();
            const returnedSet = new Set<string>();
            if (Array.isArray(items)) {
              for (const item of items) {
                if (item?.identifier) {
                  returnedSet.add(item.identifier);
                  rarityCache.set(item.identifier, extractRarity(item));
                }
              }
            }
            for (const id of chunk) {
              if (!returnedSet.has(id)) {
                rarityCache.set(id, null);
              }
            }
            persistCache();
            if (!cancelled) {
              setVersion((v) => v + 1);
            }
          }
        }
      } catch {
        // Non-fatal: keep partial results
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, idsKey]);

  return {
    getRank: (identifier: string): number | null => {
      void version;
      return rarityCache.get(identifier)?.rank ?? null;
    },
    isLoading,
  };
}
