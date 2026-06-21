import { CapitalSnapshot } from '../aggregator/types.js';

const ALERT_BCH_MIN  = parseInt(process.env.ALERT_BCH_MIN_SATS ?? '500000', 10);
const ALERT_BNB_MIN  = parseFloat(process.env.ALERT_BNB_MIN ?? '0.05');
const ALERT_SOL_MIN  = parseFloat(process.env.ALERT_SOL_MIN ?? '0.1');

export interface CapitalAlert {
    level:   'warn' | 'critical';
    chain:   string;
    message: string;
}

export function checkAlerts(snap: CapitalSnapshot): CapitalAlert[] {
    const alerts: CapitalAlert[] = [];

    if (snap.bchSats_total < ALERT_BCH_MIN) {
        alerts.push({
            level:   snap.bchSats_total < ALERT_BCH_MIN / 2 ? 'critical' : 'warn',
            chain:   'BCH',
            message: `Total BCH balance ${snap.bchSats_total} sats is below threshold ${ALERT_BCH_MIN} sats`,
        });
    }

    if (snap.bnbBalance < ALERT_BNB_MIN) {
        alerts.push({
            level:   snap.bnbBalance < ALERT_BNB_MIN / 2 ? 'critical' : 'warn',
            chain:   'BSC',
            message: `BNB balance ${snap.bnbBalance.toFixed(4)} is below threshold ${ALERT_BNB_MIN}`,
        });
    }

    if (snap.solBalance < ALERT_SOL_MIN) {
        alerts.push({
            level:   snap.solBalance < ALERT_SOL_MIN / 2 ? 'critical' : 'warn',
            chain:   'Solana',
            message: `SOL balance ${snap.solBalance.toFixed(4)} is below threshold ${ALERT_SOL_MIN}`,
        });
    }

    if (snap.utilizationRatio > 0.8) {
        alerts.push({
            level:   'warn',
            chain:   'BCH',
            message: `Capital utilization at ${(snap.utilizationRatio * 100).toFixed(1)}% — consider adding BCH`,
        });
    }

    return alerts;
}

export function formatCapitalSummary(snap: CapitalSnapshot): string {
    const lines = [
        `BCH (total): ${(snap.bchSats_total / 1e8).toFixed(6)} BCH`,
        `  cashtoken-relayer: ${(snap.bchSats_cashtoken / 1e8).toFixed(6)} BCH`,
        `  bsc-bch-server:    ${(snap.bchSats_bscBch    / 1e8).toFixed(6)} BCH`,
        `  sol-bch-zk-server: ${(snap.bchSats_solBch    / 1e8).toFixed(6)} BCH`,
        `BNB: ${snap.bnbBalance.toFixed(4)} BNB`,
        `SOL: ${snap.solBalance.toFixed(4)} SOL`,
        `Deployed BCH: ${(snap.deployedBchSats / 1e8).toFixed(6)} BCH (${(snap.utilizationRatio * 100).toFixed(1)}% utilization)`,
        `Available BCH: ${(snap.availableBchSats / 1e8).toFixed(6)} BCH`,
    ];
    return lines.join('\n');
}
