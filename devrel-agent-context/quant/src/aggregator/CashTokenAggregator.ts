import { UnifiedIntent, UnifiedDirection, UnifiedStatus, IntentType, CapitalSnapshot } from './types.js';

const BASE = process.env.CASHTOKEN_RELAYER_URL ?? 'http://localhost:3005';

interface StoredIntent {
    id: string;
    type: 'LIMIT_ORDER' | 'DUTCH_AUCTION';
    makerAddress: string;
    contractAddress: string;
    sellToken: string;
    buyToken: string;
    sellAmount: string;
    buyAmount: string;
    status: string;
    fillTxid?: string;
    createdAt: number;
    expiryTime?: number;
    startBuyAmount?: string;
    endBuyAmount?: string;
    duration?: number;
}

function mapStatus(s: string): UnifiedStatus {
    const map: Record<string, UnifiedStatus> = {
        pending:   'PENDING',
        filled:    'COMPLETED',
        cancelled: 'FAILED',
        expired:   'EXPIRED',
        refunded:  'REFUNDED',
    };
    return map[s] ?? 'FAILED';
}

function mapDirection(sell: string, buy: string): UnifiedDirection {
    const isBchSell = !sell || sell === 'BCH';
    const isBchBuy  = !buy  || buy  === 'BCH';
    if (isBchSell && !isBchBuy) return 'BCH_TO_TOKEN';
    if (!isBchSell && isBchBuy) return 'TOKEN_TO_BCH';
    return 'BCH_TO_TOKEN'; // BCH→BCH edge case
}

function mapType(t: string): IntentType {
    return t === 'DUTCH_AUCTION' ? 'DUTCH_AUCTION' : 'LIMIT_ORDER';
}

function computeFillRatio(intent: StoredIntent): number | undefined {
    if (intent.type !== 'DUTCH_AUCTION' || !intent.duration) return undefined;
    const startTime = Math.floor(intent.createdAt / 1000) - 7200; // MTP offset
    const endTime   = startTime + intent.duration;
    const now       = Date.now() / 1000;
    return Math.min(1, Math.max(0, (now - startTime) / (endTime - startTime)));
}

function toUnified(raw: StoredIntent): UnifiedIntent {
    return {
        id:             raw.id,
        source:         'cashtoken',
        type:           mapType(raw.type),
        direction:      mapDirection(raw.sellToken, raw.buyToken),
        status:         mapStatus(raw.status),
        sellToken:      raw.sellToken || 'BCH',
        buyToken:       raw.buyToken  || 'BCH',
        sellAmount:     raw.sellAmount,
        buyAmount:      raw.buyAmount,
        startBuyAmount: raw.startBuyAmount,
        endBuyAmount:   raw.endBuyAmount,
        fillRatio:      raw.status !== 'pending' ? undefined : computeFillRatio(raw),
        makerAddress:   raw.makerAddress,
        fillTxid:       raw.fillTxid,
        createdAt:      raw.createdAt,
        expiryTime:     raw.expiryTime,
    };
}

export async function fetchCashTokenIntents(): Promise<UnifiedIntent[]> {
    const res  = await fetch(`${BASE}/intents`);
    const data = await res.json() as { active?: StoredIntent[]; completed?: StoredIntent[] } | StoredIntent[];

    let all: StoredIntent[];
    if (Array.isArray(data)) {
        all = data;
    } else {
        all = [...(data.active ?? []), ...(data.completed ?? [])];
    }

    return all.map(toUnified);
}

export async function fetchCashTokenCapital(): Promise<Partial<CapitalSnapshot>> {
    const res  = await fetch(`${BASE}/health`);
    const data = await res.json() as { activeIntents?: number };
    return {
        activeIntents_cashtoken: data.activeIntents ?? 0,
        // BCH balance not exposed by /health; comes from relayer wallet UTXO scan.
        // Use bchSats_cashtoken=0 as placeholder until a /balance endpoint is added.
        bchSats_cashtoken: 0,
    };
}
