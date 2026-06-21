import { CapitalSnapshot, RelayerSnapshot } from '../aggregator/types.js';
import { CapitalAlert }                     from '../metrics/CapitalTracker.js';

function pad(s: string, n: number): string {
    return s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length);
}

function bch(sats: number): string {
    return (sats / 1e8).toFixed(5) + ' BCH';
}

export function printLiveDashboard(
    snap:     RelayerSnapshot,
    capital:  CapitalSnapshot,
    alerts:   CapitalAlert[],
    metrics:  { totalFills24h: number; totalPnl24h: number; capitalVelocity: number }
) {
    console.clear();
    console.log('══════════════════════════════════════════════════════');
    console.log('  BCH Intents — Quant Dashboard');
    console.log(`  ${new Date().toISOString()}`);
    console.log('══════════════════════════════════════════════════════');
    console.log('');

    // Capital
    console.log('  CAPITAL');
    console.log(`  BCH (cashtoken-relayer) : ${bch(capital.bchSats_cashtoken)}`);
    console.log(`  BCH (bsc-bch-server)    : ${bch(capital.bchSats_bscBch)}`);
    console.log(`  BCH (sol-bch-zk-server) : ${bch(capital.bchSats_solBch)}`);
    console.log(`  BCH total               : ${bch(capital.bchSats_total)}`);
    console.log(`  BNB                     : ${capital.bnbBalance.toFixed(4)} BNB`);
    console.log(`  SOL                     : ${capital.solBalance.toFixed(4)} SOL`);
    console.log(`  Utilization             : ${(capital.utilizationRatio * 100).toFixed(1)}%`);
    console.log('');

    // Active intents
    console.log('  ACTIVE INTENTS');
    console.log(`  cashtoken-relayer   : ${capital.activeIntents_cashtoken}`);
    console.log(`  bsc-bch-server      : ${capital.activeIntents_bscBch}`);
    console.log(`  sol-bch-zk-server   : ${capital.activeIntents_solBch}`);
    console.log('');

    // 24h metrics
    console.log('  LAST 24h');
    console.log(`  Fills               : ${metrics.totalFills24h}`);
    console.log(`  Net P&L             : ${metrics.totalPnl24h} sats`);
    console.log(`  Capital velocity    : ${metrics.capitalVelocity.toFixed(0)} sats/hr`);
    console.log('');

    // Alerts
    if (alerts.length > 0) {
        console.log('  ALERTS');
        for (const a of alerts) {
            const icon = a.level === 'critical' ? '🚨' : '⚠️';
            console.log(`  ${icon} [${a.chain}] ${a.message}`);
        }
        console.log('');
    }

    console.log('══════════════════════════════════════════════════════');
}
