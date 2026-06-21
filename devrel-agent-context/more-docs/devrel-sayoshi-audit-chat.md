# Sayoshi Nakamario — Contract Audit Chat Logs

This document contains the raw chat logs from Sayoshi Nakamario's security review of the CashScript swap contracts, along with extracted key takeaways.

## Chat: Mar 2, 2026

### Key Takeaways & Action Items
1. **tx.locktime Interpretation**: Sayoshi caught that `tx.locktime` is a block number if `< 500,000,000` and a unix timestamp if `≥ 500,000,000`. Our contracts assumed timestamp but never enforced it. **Fixed: Added `require(currentTime >= 500000000)`.**
2. **Permissionless fill() — 3rd-Party UTXO Drain**: No whitelist on `fill()` + no input count constraint = a malicious frontend acting as both Maker & Resolver could drain a victim's UTXO via a 3rd input. **Fixed: Added `require(tx.inputs.length == 2)`.**
3. **Architecture Question**: Sayoshi asked if the design is THORChain-like. Answer: similar "off-chain watchers, on-chain settlement" pattern, but permissionless resolvers (no bonding), JIT liquidity (no pools), and covenant enforcement (not economic security). Closer to UniswapX / CoW Protocol.
4. **Referral**: Sayoshi was referred by @fxcfg and noted limited time availability.

---

### Raw Chat Transcript
```text
Sayoshi Nakamario, [3/2/2026 3:35 AM]
Thanks, got in. Is the overall design a thorchain-like system where 'resolver nodes' monitor multiple blockchains and trigger sales/fills as users create contracts on each chain?

Sayoshi Nakamario, [3/2/2026 3:49 AM]
so just looking at the LimitOrderSwap.cash:
    // Expiry time (unix timestamp) — order is invalid after this
    int expiryTime

        // Must be before expiry
        int currentTime = tx.locktime;
        require(currentTime < expiryTime);
note that tx.locktime is a blocknumber if the number is < 500,000,000 and considered a unix timestamp if above that: https://cashscript.org/docs/language/globals#txtime

for the rest of the fill() function:
there is no whitelist for calling fill() so anyone can do it and 'be' the resolver (provide resolverPk and resolverSig). there's also no limits on the tx outside of making the Maker happy (getting their buyAmount) and the resolver happy (getting their sellAmount), so this means if a 3rd input is included (e.g. Maker, Resolver, UserB) then the UserB utxo could be drained, giving it all to the maker and/or resolver. 
e.g.: a malicious app hosts a frontend that allows users to interact with fill() but it builds tx's such that the malicious app is both the Maker & Resolver. This is more a personal design choice if you want the contracts to allow this to be possible or not

Sayoshi Nakamario (earlier)
Hi Antony, @fxcfg mentioned you to me. I can take a quick peak but not sure how much I know will overlap with it
```
