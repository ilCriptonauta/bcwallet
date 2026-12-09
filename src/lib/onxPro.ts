import BigNumber from 'bignumber.js';

export const ONX_TOKEN_IDENTIFIER = 'ONX-3e51c8';
export const ONX_PRO_MIN_USD = 30;

export interface OnxProStatus {
  hasOnxPro: boolean;
  onxBalance: number;
  onxPriceUsd: number;
  onxValueUsd: number;
  requiredUsd: number;
}

/**
 * Checks whether a wallet holds at least `minUsd` (default $30) worth of $ONX (ONX-3e51c8)
 * using live balance and USD price from the MultiversX API.
 */
export async function checkOnxProAccess(
  apiAddress: string,
  walletAddress: string,
  minUsd: number = ONX_PRO_MIN_USD
): Promise<OnxProStatus> {
  const empty: OnxProStatus = {
    hasOnxPro: false,
    onxBalance: 0,
    onxPriceUsd: 0,
    onxValueUsd: 0,
    requiredUsd: minUsd,
  };

  if (!apiAddress || !walletAddress) return empty;

  try {
    const accountTokenRes = await fetch(
      `${apiAddress}/accounts/${walletAddress}/tokens/${ONX_TOKEN_IDENTIFIER}`,
      { headers: { Accept: 'application/json' } }
    );

    if (!accountTokenRes.ok) {
      // 404 means the wallet does not hold any ONX
      return empty;
    }

    const tokenData = await accountTokenRes.json();
    const rawBalance = tokenData?.balance;
    if (!rawBalance || rawBalance === '0') {
      return empty;
    }

    const decimals = typeof tokenData?.decimals === 'number' ? tokenData.decimals : 18;
    const balanceNum = new BigNumber(rawBalance).shiftedBy(-decimals).toNumber();
    if (!Number.isFinite(balanceNum) || balanceNum <= 0) {
      return empty;
    }

    let priceUsd = typeof tokenData?.price === 'number' && tokenData.price > 0 ? tokenData.price : 0;

    // Fallback to global token endpoint if account token response did not include price
    if (priceUsd <= 0) {
      try {
        const globalTokenRes = await fetch(`${apiAddress}/tokens/${ONX_TOKEN_IDENTIFIER}`, {
          headers: { Accept: 'application/json' },
        });
        if (globalTokenRes.ok) {
          const globalData = await globalTokenRes.json();
          if (typeof globalData?.price === 'number' && globalData.price > 0) {
            priceUsd = globalData.price;
          }
        }
      } catch {
        // Non-fatal
      }
    }

    const valueUsd =
      typeof tokenData?.valueUsd === 'number' && tokenData.valueUsd > 0
        ? tokenData.valueUsd
        : balanceNum * priceUsd;

    return {
      hasOnxPro: valueUsd >= minUsd,
      onxBalance: balanceNum,
      onxPriceUsd: priceUsd,
      onxValueUsd: valueUsd,
      requiredUsd: minUsd,
    };
  } catch {
    return empty;
  }
}
