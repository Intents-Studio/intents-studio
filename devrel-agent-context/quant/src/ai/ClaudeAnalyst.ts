import Anthropic from '@anthropic-ai/sdk';
import { CapitalSnapshot } from '../aggregator/types.js';
import { PairStats } from '../store/QuantStore.js';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface AnalysisInput {
    periodHours:   number;
    totalFills:    number;
    totalPnlSats:  number;
    pairStats:     PairStats[];
    capital:       CapitalSnapshot;
    recentFills: Array<{
        relayer:     string;
        pair:        string;
        pnlSats:     number;
        fillRatio?:  number;
        type:        string;
        direction:   string;
    }>;
}

const SYSTEM_PROMPT = `You are a quantitative analyst for a BCH (Bitcoin Cash) cross-chain intent protocol.
The solver fills intents — limit orders, Dutch auctions, and ZK-based cross-chain swaps
across three relayers: cashtoken-relayer (BCH CashTokens), bsc-bch-server (BSC↔BCH ZK STARK),
and sol-bch-zk-server (Solana↔BCH ZK FRI).

You receive structured JSON with fill data, P&L per trade, and capital status.
Respond with a concise financial analysis in markdown format covering:
1. Which pairs/relayers are generating the most P&L and why
2. Dutch auction fill timing analysis (fillRatio 0=start price, 1=maximum discount)
3. Capital allocation efficiency across chains
4. Liquidity risks or concentration concerns
5. Three concrete recommendations the solver operator should act on

Be specific with numbers. Keep the total response under 600 words.`;

export async function analyzeWithClaude(input: AnalysisInput): Promise<string> {
    const userMessage = JSON.stringify(input, null, 2);

    const response = await client.messages.create({
        model:      'claude-sonnet-4-6',
        max_tokens: 1024,
        system:     SYSTEM_PROMPT,
        messages: [
            { role: 'user', content: `Analyze this solver performance data:\n\n${userMessage}` }
        ],
    });

    const block = response.content[0];
    return block.type === 'text' ? block.text : '';
}

export async function quickCapitalAdvice(capital: CapitalSnapshot): Promise<string> {
    const prompt = `BCH solver capital snapshot:
- BCH total: ${(capital.bchSats_total / 1e8).toFixed(6)} BCH
- Deployed (active intents): ${(capital.deployedBchSats / 1e8).toFixed(6)} BCH (${(capital.utilizationRatio * 100).toFixed(1)}%)
- BNB (BSC solver): ${capital.bnbBalance.toFixed(4)}
- SOL (Solana solver): ${capital.solBalance.toFixed(4)}
- Active intents: cashtoken=${capital.activeIntents_cashtoken}, bsc-bch=${capital.activeIntents_bscBch}, sol-bch=${capital.activeIntents_solBch}

Give one paragraph of capital management advice. Focus on rebalancing risk and any immediate action needed.`;

    const response = await client.messages.create({
        model:      'claude-sonnet-4-6',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    return block.type === 'text' ? block.text : '';
}
