import * as fs from 'fs';
import * as path from 'path';
import { UnifiedIntent, CapitalSnapshot } from '../aggregator/types.js';

const STORE_DIR   = process.env.STORE_DIR ?? './data';
const FILLS_FILE  = path.join(STORE_DIR, 'fills.json');
const CAPITAL_FILE = path.join(STORE_DIR, 'capital.json');

interface FillRecord {
    intent:    UnifiedIntent;
    pnlSats:   number;
    pnlUsd?:   number;
    recordedAt: number;
}

let fills:    FillRecord[]       = [];
let capitals: CapitalSnapshot[]  = [];

export function init() {
    fs.mkdirSync(STORE_DIR, { recursive: true });
    try { fills    = JSON.parse(fs.readFileSync(FILLS_FILE,  'utf8')); } catch { /* first run */ }
    try { capitals = JSON.parse(fs.readFileSync(CAPITAL_FILE,'utf8')); } catch { /* first run */ }
}

function saveFills()    { fs.writeFileSync(FILLS_FILE,   JSON.stringify(fills,    null, 2)); }
function saveCapitals() { fs.writeFileSync(CAPITAL_FILE, JSON.stringify(capitals, null, 2)); }

export function recordFill(intent: UnifiedIntent, pnlSats: number, pnlUsd?: number) {
    fills.push({ intent, pnlSats, pnlUsd, recordedAt: Date.now() });
    saveFills();
}

export function recordCapitalSnapshot(snap: CapitalSnapshot) {
    capitals.push(snap);
    // Keep last 2016 snapshots (~1 week at 30s intervals)
    if (capitals.length > 2016) capitals.splice(0, capitals.length - 2016);
    saveCapitals();
}

export function getRecentFills(hoursBack = 24): FillRecord[] {
    const cutoff = Date.now() - hoursBack * 3600_000;
    return fills.filter(f => f.recordedAt >= cutoff);
}

export function getAllFills(): FillRecord[] {
    return fills;
}

export function getLatestCapital(): CapitalSnapshot | undefined {
    return capitals[capitals.length - 1];
}

export function getCapitalHistory(hoursBack = 24): CapitalSnapshot[] {
    const cutoff = Date.now() - hoursBack * 3600_000;
    return capitals.filter(c => c.timestamp >= cutoff);
}

export interface PairStats {
    pair:       string;
    fills:      number;
    totalPnlSats: number;
    avgFillRatio?: number;
}

export function computePairStats(hoursBack = 24): PairStats[] {
    const recent = getRecentFills(hoursBack);
    const map = new Map<string, { fills: number; totalPnl: number; ratioSum: number; ratioCount: number }>();

    for (const f of recent) {
        const key = `${f.intent.sellToken}/${f.intent.buyToken}`;
        const cur = map.get(key) ?? { fills: 0, totalPnl: 0, ratioSum: 0, ratioCount: 0 };
        cur.fills++;
        cur.totalPnl += f.pnlSats;
        if (f.intent.fillRatio != null) { cur.ratioSum += f.intent.fillRatio; cur.ratioCount++; }
        map.set(key, cur);
    }

    return Array.from(map.entries()).map(([pair, v]) => ({
        pair,
        fills:         v.fills,
        totalPnlSats:  v.totalPnl,
        avgFillRatio:  v.ratioCount > 0 ? v.ratioSum / v.ratioCount : undefined,
    })).sort((a, b) => b.totalPnlSats - a.totalPnlSats);
}
