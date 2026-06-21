import 'dotenv/config';
import { fetchSnapshot, buildCapitalSnapshot, diffIntents } from './aggregator/IntentAggregator.js';
import { annotateFilledIntent } from './metrics/ProfitabilityEngine.js';
import { monitorLiquidity, printAlerts } from './metrics/LiquidityMonitor.js';
import { analyzeWithClaude } from './ai/ClaudeAnalyst.js';
import { buildMarkdownReport, saveReport } from './reports/ReportGenerator.js';
import { printLiveDashboard } from './reports/Dashboard.js';
import {
    init as storeInit,
    recordFill,
    recordCapitalSnapshot,
    getRecentFills,
    computePairStats,
    getAllFills,
} from './store/QuantStore.js';
import { UnifiedIntent, RelayerSnapshot, CapitalSnapshot } from './aggregator/types.js';

const POLL_MS     = parseInt(process.env.POLL_INTERVAL_SEC ?? '30', 10) * 1000;
const ONCE_MODE   = process.argv.includes('--once');

let prevSnapshot:       RelayerSnapshot | null = null;
let prevCapital:        CapitalSnapshot | null = null;
let lastReportDate:     string = '';

function today(): string {
    return new Date().toISOString().slice(0, 10);
}

async function runReport(capital: CapitalSnapshot, alerts: any[]) {
    const date     = today();
    const fills24h = getRecentFills(24);
    const pairStats = computePairStats(24);

    const byRelayer = {
        cashtoken: { fills: 0, pnlSats: 0 },
        bscBch:    { fills: 0, pnlSats: 0 },
        solBch:    { fills: 0, pnlSats: 0 },
    };
    let totalPnl = 0;
    let completed = 0;
    let failed = 0;

    for (const f of fills24h) {
        const src = f.intent.source;
        if (src === 'cashtoken') {
            byRelayer.cashtoken.fills++;
            byRelayer.cashtoken.pnlSats += f.pnlSats;
        } else if (src === 'bsc-bch') {
            byRelayer.bscBch.fills++;
        } else {
            byRelayer.solBch.fills++;
        }
        totalPnl += f.pnlSats;
        if (f.intent.status === 'COMPLETED') completed++;
        else if (f.intent.status === 'FAILED') failed++;
    }

    let aiAnalysis: string | undefined;
    if (process.env.ANTHROPIC_API_KEY) {
        try {
            aiAnalysis = await analyzeWithClaude({
                periodHours:  24,
                totalFills:   fills24h.length,
                totalPnlSats: totalPnl,
                pairStats,
                capital,
                recentFills: fills24h.slice(-50).map(f => ({
                    relayer:    f.intent.source,
                    pair:       `${f.intent.sellToken}/${f.intent.buyToken}`,
                    pnlSats:    f.pnlSats,
                    fillRatio:  f.intent.fillRatio,
                    type:       f.intent.type,
                    direction:  f.intent.direction,
                })),
            });
        } catch (e: any) {
            console.error('[ai] Claude analysis failed:', e.message);
        }
    }

    const reportData = {
        date,
        periodHours:    24,
        totalFills:     fills24h.length,
        completedFills: completed,
        failedFills:    failed,
        totalPnlSats:   totalPnl,
        pairStats,
        capital,
        alerts,
        aiAnalysis,
        byRelayer,
    };

    const markdown = buildMarkdownReport(reportData);
    saveReport(markdown, reportData);
    console.log(markdown.slice(0, 800) + '\n...[full report saved]');
}

async function tick() {
    const snap    = await fetchSnapshot();
    const capital = buildCapitalSnapshot(snap);

    // Detect new/changed intents since last tick
    const allCurr = [
        ...snap.cashtoken.intents,
        ...snap.bscBch.intents,
        ...snap.solBch.intents,
    ];

    if (prevSnapshot) {
        const allPrev = [
            ...prevSnapshot.cashtoken.intents,
            ...prevSnapshot.bscBch.intents,
            ...prevSnapshot.solBch.intents,
        ];
        const changed = diffIntents(allPrev, allCurr);
        for (const intent of changed) {
            if (intent.status === 'COMPLETED' || intent.status === 'FILLED') {
                const annotated = annotateFilledIntent(intent);
                recordFill(annotated, annotated.pnlSats ?? 0, annotated.pnlUsd);
                console.log(`[fill] ${intent.source} ${intent.id} → ${intent.status} (P&L: ${annotated.pnlSats ?? 0} sats)`);
            }
        }
    }

    recordCapitalSnapshot(capital);

    const { alerts, newAlerts, capitalVelocity } = monitorLiquidity(capital, prevCapital ?? undefined);
    if (newAlerts.length > 0) printAlerts(newAlerts);

    const fills24h = getRecentFills(24);
    printLiveDashboard(snap, capital, alerts, {
        totalFills24h:   fills24h.length,
        totalPnl24h:     fills24h.reduce((s, f) => s + f.pnlSats, 0),
        capitalVelocity,
    });

    // Trigger daily report once at midnight UTC
    const dt = today();
    if (dt !== lastReportDate) {
        lastReportDate = dt;
        await runReport(capital, alerts);
    }

    prevSnapshot = snap;
    prevCapital  = capital;
}

async function main() {
    storeInit();
    console.log('[quant] BCH Intents Quant started');

    if (ONCE_MODE) {
        await tick();
        return;
    }

    while (true) {
        try {
            await tick();
        } catch (e: any) {
            console.error('[quant] tick error:', e.message);
        }
        await new Promise(r => setTimeout(r, POLL_MS));
    }
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
