/**
 * Canonical types used across all three relayers.
 * Each relayer has its own schema; these are the unified forms.
 */

export type RelayerSource = 'cashtoken' | 'bsc-bch' | 'sol-bch';

export type UnifiedDirection =
    | 'BCH_TO_TOKEN'   // cashtoken: seller gets CashToken
    | 'TOKEN_TO_BCH'   // cashtoken: seller gets BCH
    | 'BSC_TO_BCH'
    | 'BCH_TO_BSC'
    | 'SOL_TO_BCH'
    | 'BCH_TO_SOL'
    | 'USDC_TO_BCH'
    | 'BCH_TO_USDC';

export type UnifiedStatus =
    | 'PENDING'
    | 'ACTIVE'         // source locked, solver filling
    | 'FILLED'         // solver filled destination
    | 'COMPLETED'      // solver claimed source — swap fully done
    | 'REFUNDED'
    | 'FAILED'
    | 'EXPIRED';

export type IntentType = 'LIMIT_ORDER' | 'DUTCH_AUCTION' | 'HTLC' | 'ZK_FRI';

export interface UnifiedIntent {
    id:            string;
    source:        RelayerSource;
    type:          IntentType;
    direction:     UnifiedDirection;
    status:        UnifiedStatus;

    sellToken:     string;    // 'BCH', 'SOL', 'BNB', or token category hex
    buyToken:      string;
    sellAmount:    string;    // always a string to preserve bigint precision
    buyAmount:     string;    // the price the maker expects

    // Dutch auction pricing (cashtoken only)
    startBuyAmount?: string;
    endBuyAmount?:   string;
    fillPrice?:      string;  // actual price paid by solver at fill time
    fillRatio?:      number;  // 0–1, how far into the auction decay

    // P&L (computed by ProfitabilityEngine; sats denominated)
    pnlSats?:       number;
    pnlUsd?:        number;
    txFeeSats?:     number;

    makerAddress:  string;
    fillTxid?:     string;
    createdAt:     number;
    updatedAt?:    number;
    expiryTime?:   number;
}

export interface CapitalSnapshot {
    timestamp:        number;

    // BCH across all three solvers
    bchSats_cashtoken:  number;
    bchSats_bscBch:     number;
    bchSats_solBch:     number;
    bchSats_total:      number;

    // EVM solver (bsc-bch-server)
    bnbBalance:         number;   // in BNB
    evmAddress:         string;

    // Solana solver (sol-bch-zk-server)
    solBalance:         number;   // in SOL

    // Deployed capital = BCH locked in active intents
    deployedBchSats:    number;
    availableBchSats:   number;
    utilizationRatio:   number;   // 0–1

    // Active intent counts
    activeIntents_cashtoken: number;
    activeIntents_bscBch:    number;
    activeIntents_solBch:    number;
}

export interface RelayerSnapshot {
    timestamp:   number;
    cashtoken:   { intents: UnifiedIntent[]; capital: Partial<CapitalSnapshot> };
    bscBch:      { intents: UnifiedIntent[]; capital: Partial<CapitalSnapshot> };
    solBch:      { intents: UnifiedIntent[]; capital: Partial<CapitalSnapshot> };
}
