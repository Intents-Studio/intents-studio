import { fetchCashTokenIntents, fetchCashTokenCapital } from './CashTokenAggregator.js';
import { fetchBscBchIntents, fetchBscBchCapital }     from './BscBchAggregator.js';
import { fetchSolBchIntents, fetchSolBchCapital }     from './SolBchAggregator.js';
import { UnifiedIntent, CapitalSnapshot, RelayerSnapshot } from './types.js';

async function safeRun<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
    try {
        return await fn();
    } catch (e: any) {
        console.warn(`[aggregator] ${label} failed: ${e.message}`);
        return fallback;
    }
}

export async function fetchSnapshot(): Promise<RelayerSnapshot> {
    const now = Date.now();

    const [ctIntents, ctCapital, bscIntents, bscCapital, solIntents, solCapital] = await Promise.all([
        safeRun('cashtoken/intents',  fetchCashTokenIntents,  [] as UnifiedIntent[]),
        safeRun('cashtoken/capital',  fetchCashTokenCapital,  {}),
        safeRun('bsc-bch/intents',    fetchBscBchIntents,    [] as UnifiedIntent[]),
        safeRun('bsc-bch/capital',    fetchBscBchCapital,    {}),
        safeRun('sol-bch/intents',    fetchSolBchIntents,    [] as UnifiedIntent[]),
        safeRun('sol-bch/capital',    fetchSolBchCapital,    {}),
    ]);

    return {
        timestamp: now,
        cashtoken: { intents: ctIntents,  capital: ctCapital  },
        bscBch:    { intents: bscIntents, capital: bscCapital },
        solBch:    { intents: solIntents, capital: solCapital },
    };
}

export function buildCapitalSnapshot(snap: RelayerSnapshot): CapitalSnapshot {
    const ct  = snap.cashtoken.capital;
    const bsc = snap.bscBch.capital;
    const sol = snap.solBch.capital;

    const bchCt  = ct.bchSats_cashtoken  ?? 0;
    const bchBsc = bsc.bchSats_bscBch    ?? 0;
    const bchSol = sol.bchSats_solBch    ?? 0;
    const total  = bchCt + bchBsc + bchSol;

    // Deployed capital = sum of sellAmounts of active BCH-sell intents
    const allActive = [
        ...snap.cashtoken.intents,
        ...snap.bscBch.intents,
        ...snap.solBch.intents,
    ].filter(i => i.status === 'PENDING' || i.status === 'ACTIVE');

    let deployed = 0;
    for (const i of allActive) {
        if (i.sellToken === 'BCH') {
            deployed += Number(i.sellAmount);
        }
    }

    return {
        timestamp:              snap.timestamp,
        bchSats_cashtoken:      bchCt,
        bchSats_bscBch:         bchBsc,
        bchSats_solBch:         bchSol,
        bchSats_total:          total,
        bnbBalance:             bsc.bnbBalance     ?? 0,
        evmAddress:             bsc.evmAddress     ?? '',
        solBalance:             sol.solBalance      ?? 0,
        deployedBchSats:        deployed,
        availableBchSats:       total - deployed,
        utilizationRatio:       total > 0 ? deployed / total : 0,
        activeIntents_cashtoken: ct.activeIntents_cashtoken  ?? 0,
        activeIntents_bscBch:    bsc.activeIntents_bscBch    ?? 0,
        activeIntents_solBch:    snap.solBch.intents.filter(i => i.status === 'PENDING' || i.status === 'ACTIVE').length,
    };
}

export function diffIntents(prev: UnifiedIntent[], curr: UnifiedIntent[]): UnifiedIntent[] {
    const prevIds = new Set(prev.map(i => `${i.id}:${i.status}`));
    return curr.filter(i => !prevIds.has(`${i.id}:${i.status}`));
}
