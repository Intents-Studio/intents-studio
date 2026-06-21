import { UnifiedIntent, UnifiedDirection, UnifiedStatus, CapitalSnapshot } from './types.js';

const BASE = process.env.BSC_BCH_SERVER_URL ?? 'http://localhost:3007';

interface BscIntent {
    id: string;
    direction: 'BSC_TO_BCH' | 'BCH_TO_BSC';
    status: string;
    sellAmount: string;
    buyAmount: string;
    createdAt: number;
    updatedAt?: number;
    sourceLockTx?: string;
    sourceClaimTx?: string;
    destFillTx?: string;
    failReason?: string;
    makerAddress?: string;
}

function mapStatus(s: string): UnifiedStatus {
    const map: Record<string, UnifiedStatus> = {
        PENDING:          'PENDING',
        SOURCE_LOCKED:    'ACTIVE',
        DEST_FILLED:      'FILLED',
        GENERATING_PROOF: 'ACTIVE',
        DEST_CLAIMED:     'FILLED',
        COMPLETED:        'COMPLETED',
        FAILED:           'FAILED',
        REFUNDED:         'REFUNDED',
    };
    return map[s] ?? 'FAILED';
}

function toUnified(raw: BscIntent): UnifiedIntent {
    return {
        id:           raw.id,
        source:       'bsc-bch',
        type:         'HTLC',
        direction:    raw.direction as UnifiedDirection,
        status:       mapStatus(raw.status),
        sellToken:    raw.direction === 'BSC_TO_BCH' ? 'BNB' : 'BCH',
        buyToken:     raw.direction === 'BSC_TO_BCH' ? 'BCH' : 'BNB',
        sellAmount:   raw.sellAmount,
        buyAmount:    raw.buyAmount,
        makerAddress: raw.makerAddress ?? '',
        fillTxid:     raw.destFillTx ?? raw.sourceClaimTx,
        createdAt:    raw.createdAt,
        updatedAt:    raw.updatedAt,
    };
}

export async function fetchBscBchIntents(): Promise<UnifiedIntent[]> {
    const res  = await fetch(`${BASE}/orders`);
    const data = await res.json() as { active: BscIntent[]; completed: BscIntent[] };
    return [...(data.active ?? []), ...(data.completed ?? [])].map(toUnified);
}

export async function fetchBscBchCapital(): Promise<Partial<CapitalSnapshot>> {
    const res  = await fetch(`${BASE}/solver`);
    const data = await res.json() as {
        wallets?: {
            evm?: { balance: string; address: string };
            bch?: { balance: number };
        };
        stats?: { totalActive: number };
    };

    const bchSats = data.wallets?.bch?.balance
        ? Math.round(data.wallets.bch.balance * 1e8)
        : 0;

    return {
        bchSats_bscBch:      bchSats,
        bnbBalance:          parseFloat(data.wallets?.evm?.balance ?? '0'),
        evmAddress:          data.wallets?.evm?.address ?? '',
        activeIntents_bscBch: data.stats?.totalActive ?? 0,
    };
}
