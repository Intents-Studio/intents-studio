import { UnifiedIntent, UnifiedDirection, UnifiedStatus, CapitalSnapshot } from './types.js';

const BASE = process.env.SOL_BCH_ZK_SERVER_URL ?? 'http://localhost:3006';

interface SolIntent {
    id: string;
    direction: 'SOL_TO_BCH' | 'BCH_TO_SOL' | 'USDC_TO_BCH' | 'BCH_TO_USDC';
    status: string;
    sellAmount: string;
    buyAmount: string;
    makerAddress?: string;
    createdAt: number;
    updatedAt?: number;
    sourceLockTx?: string;
    destFillTx?: string;
    destClaimTx?: string;
    sourceClaimTx?: string;
    refundTx?: string;
    failReason?: string;
}

function mapStatus(s: string): UnifiedStatus {
    const map: Record<string, UnifiedStatus> = {
        PENDING:          'PENDING',
        SOURCE_LOCKED:    'ACTIVE',
        DEST_FILLED:      'FILLED',
        PROOF_GENERATED:  'ACTIVE',
        DEST_CLAIMED:     'FILLED',
        COMPLETED:        'COMPLETED',
        FAILED:           'FAILED',
        REFUNDED:         'REFUNDED',
    };
    return map[s] ?? 'FAILED';
}

function toUnified(raw: SolIntent): UnifiedIntent {
    const sellToken = raw.direction.startsWith('SOL')   ? 'SOL'
                    : raw.direction.startsWith('USDC')  ? 'USDC'
                    : 'BCH';
    const buyToken  = raw.direction.endsWith('BCH')     ? 'BCH'
                    : raw.direction.endsWith('SOL')     ? 'SOL'
                    : 'USDC';

    return {
        id:           raw.id,
        source:       'sol-bch',
        type:         'ZK_FRI',
        direction:    raw.direction as UnifiedDirection,
        status:       mapStatus(raw.status),
        sellToken,
        buyToken,
        sellAmount:   raw.sellAmount,
        buyAmount:    raw.buyAmount,
        makerAddress: raw.makerAddress ?? '',
        fillTxid:     raw.sourceClaimTx ?? raw.destFillTx,
        createdAt:    raw.createdAt,
        updatedAt:    raw.updatedAt,
    };
}

export async function fetchSolBchIntents(): Promise<UnifiedIntent[]> {
    const res  = await fetch(`${BASE}/solver`);
    if (!res.ok) return [];
    const data = await res.json() as { active?: SolIntent[]; completed?: SolIntent[] };
    return [...(data.active ?? []), ...(data.completed ?? [])].map(toUnified);
}

export async function fetchSolBchCapital(): Promise<Partial<CapitalSnapshot>> {
    const res  = await fetch(`${BASE}/health`);
    if (!res.ok) return {};
    const data = await res.json() as {
        networks?: {
            testnet?: { bch?: { balance: number }; solana?: { balance: number } };
            mainnet?: { bch?: { balance: number }; solana?: { balance: number } };
        };
    };

    const net = data.networks?.mainnet ?? data.networks?.testnet;
    return {
        bchSats_solBch: Math.round((net?.bch?.balance ?? 0) * 1e8),
        solBalance:     net?.solana?.balance ?? 0,
    };
}
