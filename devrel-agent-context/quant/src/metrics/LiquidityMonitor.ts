import { CapitalSnapshot } from '../aggregator/types.js';
import { checkAlerts, CapitalAlert } from './CapitalTracker.js';

const VELOCITY_WINDOW_H = 24;

let lastAlerts: CapitalAlert[] = [];

export function monitorLiquidity(snap: CapitalSnapshot, prevSnap?: CapitalSnapshot): {
    alerts:          CapitalAlert[];
    newAlerts:       CapitalAlert[];
    capitalVelocity: number;  // BCH sats filled per hour based on capital drawdown
} {
    const alerts    = checkAlerts(snap);
    const alertKeys = new Set(alerts.map(a => `${a.chain}:${a.message}`));
    const oldKeys   = new Set(lastAlerts.map(a => `${a.chain}:${a.message}`));
    const newAlerts = alerts.filter(a => !oldKeys.has(`${a.chain}:${a.message}`));
    lastAlerts      = alerts;

    let capitalVelocity = 0;
    if (prevSnap) {
        const deltaSats = prevSnap.bchSats_total - snap.bchSats_total;
        const deltaHrs  = (snap.timestamp - prevSnap.timestamp) / 3_600_000;
        capitalVelocity = deltaHrs > 0 ? deltaSats / deltaHrs : 0;
    }

    return { alerts, newAlerts, capitalVelocity };
}

export function printAlerts(alerts: CapitalAlert[]) {
    for (const a of alerts) {
        const icon = a.level === 'critical' ? '🚨' : '⚠️';
        console.warn(`${icon} [${a.chain}] ${a.message}`);
    }
}
