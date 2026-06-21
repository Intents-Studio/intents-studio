import { UnifiedIntent } from '../aggregator/types.js';

const BCH_TX_FEE_SATS    = 3000;   // ~3000 sats per BCH transaction
const BSC_GAS_SATS        = 1500;   // approximate BSC gas in BCH-equivalent sats
const SOLANA_TX_FEE_SATS  = 200;    // ~0.000005 SOL ≈ negligible; use symbolic 200

/**
 * Compute P&L in sats for a completed intent.
 *
 * cashtoken:  P&L = sellAmount (received) - fillPrice (paid) - txFee
 * bsc-bch:    P&L = buyAmount_usd - sellAmount_usd (need oracle) — returns 0 without oracle
 * sol-bch:    same as bsc-bch
 *
 * Returns { pnlSats, txFeeSats }
 */
export function computePnl(intent: UnifiedIntent): { pnlSats: number; txFeeSats: number } {
    if (intent.source === 'cashtoken') {
        const received  = Number(intent.sellAmount);   // tokens or sats the solver gained
        const paid      = Number(intent.fillPrice ?? intent.buyAmount);
        const fee       = BCH_TX_FEE_SATS;

        if (intent.sellToken === 'BCH') {
            // TOKEN→BCH: solver paid tokens, received BCH sats
            // P&L in sats = received - paid (both already in sats)
            return { pnlSats: received - paid - fee, txFeeSats: fee };
        } else {
            // BCH→TOKEN: solver paid BCH sats, received tokens
            // We can only compute sats P&L when token has BCH valuation
            // Return approximate: received token units - paid sats (ignores exchange rate)
            // ReportGenerator will annotate "requires oracle price"
            return { pnlSats: 0 - paid - fee, txFeeSats: fee };
        }
    }

    if (intent.source === 'bsc-bch') {
        return { pnlSats: 0, txFeeSats: BSC_GAS_SATS };
    }

    if (intent.source === 'sol-bch') {
        return { pnlSats: 0, txFeeSats: SOLANA_TX_FEE_SATS };
    }

    return { pnlSats: 0, txFeeSats: 0 };
}

export function annotateFilledIntent(intent: UnifiedIntent): UnifiedIntent {
    if (intent.status !== 'COMPLETED' && intent.status !== 'FILLED') return intent;

    const { pnlSats, txFeeSats } = computePnl(intent);
    return { ...intent, pnlSats, txFeeSats };
}

/**
 * For Dutch auctions, compute the marginal gain from waiting.
 * fillRatio=1 means maximum possible discount; fillRatio=0 means no discount.
 */
export function dutchAuctionOpportunity(intent: UnifiedIntent): {
    bestPossiblePrice: number;
    actualPrice: number;
    leftOnTable: number;
} | null {
    if (intent.type !== 'DUTCH_AUCTION' || !intent.startBuyAmount || !intent.endBuyAmount) {
        return null;
    }
    const start  = Number(intent.startBuyAmount);
    const end    = Number(intent.endBuyAmount);
    const actual = Number(intent.fillPrice ?? intent.buyAmount);
    return {
        bestPossiblePrice: end,
        actualPrice:       actual,
        leftOnTable:       actual - end,  // sats solver could have saved by waiting
    };
}
