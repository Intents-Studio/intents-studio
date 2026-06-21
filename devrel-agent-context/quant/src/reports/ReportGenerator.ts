import * as fs from 'fs';
import * as path from 'path';
import { CapitalSnapshot } from '../aggregator/types.js';
import { CapitalAlert }    from '../metrics/CapitalTracker.js';
import { PairStats }       from '../store/QuantStore.js';
import { formatCapitalSummary } from '../metrics/CapitalTracker.js';

const REPORTS_DIR = process.env.REPORTS_DIR ?? './reports';

export interface ReportData {
    date:           string;
    periodHours:    number;
    totalFills:     number;
    completedFills: number;
    failedFills:    number;
    totalPnlSats:   number;
    pairStats:      PairStats[];
    capital:        CapitalSnapshot;
    alerts:         CapitalAlert[];
    aiAnalysis?:    string;
    byRelayer: {
        cashtoken: { fills: number; pnlSats: number };
        bscBch:    { fills: number; pnlSats: number };
        solBch:    { fills: number; pnlSats: number };
    };
}

function bch(sats: number): string {
    return (sats / 1e8).toFixed(6) + ' BCH';
}

export function buildMarkdownReport(data: ReportData): string {
    const lines: string[] = [];

    lines.push(`# BCH Intents Quant Report — ${data.date}`);
    lines.push('');
    lines.push(`> Period: last ${data.periodHours}h  |  Generated: ${new Date().toISOString()}`);
    lines.push('');

    // Summary
    lines.push('## Summary');
    lines.push('');
    lines.push(`| Metric | Value |`);
    lines.push(`|--------|-------|`);
    lines.push(`| Total fills | ${data.totalFills} (completed: ${data.completedFills}, failed: ${data.failedFills}) |`);
    lines.push(`| Net P&L (BCH intents) | ${bch(data.totalPnlSats)} |`);
    lines.push(`| Capital utilization | ${(data.capital.utilizationRatio * 100).toFixed(1)}% |`);
    lines.push(`| Active intents | ${data.capital.activeIntents_cashtoken + data.capital.activeIntents_bscBch + data.capital.activeIntents_solBch} |`);
    lines.push('');

    // By Relayer
    lines.push('## Fills by Relayer');
    lines.push('');
    lines.push(`| Relayer | Fills | P&L (sats) |`);
    lines.push(`|---------|-------|-----------|`);
    lines.push(`| cashtoken-relayer | ${data.byRelayer.cashtoken.fills} | ${data.byRelayer.cashtoken.pnlSats} |`);
    lines.push(`| bsc-bch-server | ${data.byRelayer.bscBch.fills} | requires oracle |`);
    lines.push(`| sol-bch-zk-server | ${data.byRelayer.solBch.fills} | requires oracle |`);
    lines.push('');

    // Pair stats
    if (data.pairStats.length > 0) {
        lines.push('## Top Pairs by P&L');
        lines.push('');
        lines.push(`| Pair | Fills | Total P&L (sats) | Avg Fill Ratio |`);
        lines.push(`|------|-------|-----------------|----------------|`);
        for (const p of data.pairStats.slice(0, 10)) {
            const ratio = p.avgFillRatio != null ? (p.avgFillRatio * 100).toFixed(0) + '%' : 'N/A';
            lines.push(`| ${p.pair} | ${p.fills} | ${p.totalPnlSats} | ${ratio} |`);
        }
        lines.push('');
    }

    // Capital
    lines.push('## Capital Status');
    lines.push('');
    lines.push('```');
    lines.push(formatCapitalSummary(data.capital));
    lines.push('```');
    lines.push('');

    // Alerts
    if (data.alerts.length > 0) {
        lines.push('## Alerts');
        lines.push('');
        for (const a of data.alerts) {
            const icon = a.level === 'critical' ? '🚨' : '⚠️';
            lines.push(`- ${icon} **[${a.chain}]** ${a.message}`);
        }
        lines.push('');
    }

    // AI analysis
    if (data.aiAnalysis) {
        lines.push('## AI Analysis (Claude)');
        lines.push('');
        lines.push(data.aiAnalysis);
        lines.push('');
    }

    return lines.join('\n');
}

export function saveReport(markdown: string, jsonData: ReportData) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
    const base = path.join(REPORTS_DIR, jsonData.date);
    fs.writeFileSync(`${base}.md`,   markdown);
    fs.writeFileSync(`${base}.json`, JSON.stringify(jsonData, null, 2));
    console.log(`[report] saved ${base}.md`);
}
