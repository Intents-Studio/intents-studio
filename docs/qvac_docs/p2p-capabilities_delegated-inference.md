# Delegated Inference - QVAC P2P Capabilities

Source: https://docs.qvac.tether.io/p2p-capabilities/delegated-inference

## Overview

Lets a **consumer** delegate inference requests to a remote **provider** in a P2P manner over the [Hyperswarm](https://docs.pears.com/building-blocks/hyperswarm) DHT. Use it when an inference requires more resources than the local device is able to provide.

Connectivity is direct: the consumer opens a `dht.connect(providerPublicKey)` connection straight to the provider — there is no topic or discovery phase. The provider exposes itself on the DHT via its keypair, and consumers connect by public key.

Delegation is configured at model-load time by passing a `delegate` object to `loadModel()`. The provider is started separately using `startQVACProvider()`.

## Functions

**Provider:**
1. `startQVACProvider()` — bind the DHT server on the provider's keypair and start accepting delegated requests
2. `stopQVACProvider()` — stop accepting requests

**Consumer:**
1. `loadModel()` — with `delegate` option
2. `completion()` / `transcribe()` / `translate()` / etc. — same as local
3. `unloadModel()`

## Provider

Binds the DHT server on its keypair and serves delegated requests. It publishes its public key; consumers use that key to connect directly.

## Consumer

Creates a delegated model via `loadModel({ delegate: ... })`.

`delegate` main options:
- `providerPublicKey`: provider public key (required)
- `timeout`: request timeout in ms. Use a generous value (e.g. `60_000`) on the first call — cold-DHT bootstrap can take 15–45s. Subsequent calls reuse the open socket and are sub-second.
- `fallbackToLocal`: if `true`, run locally when delegation fails (optional)
- `forceNewConnection`: if `true`, do not reuse cached connections (optional)

## Code Examples

### Consumer (TypeScript)

```typescript
import { completion, LLAMA_3_2_1B_INST_Q4_0, loadModel, close } from "@qvac/sdk";

const providerPublicKey = process.argv[2];

const modelId = await loadModel({
  modelSrc: LLAMA_3_2_1B_INST_Q4_0,
  delegate: {
    providerPublicKey,
    timeout: 60_000,
    fallbackToLocal: true,
  },
  onProgress: (p) => {
    const mb = (n: number) => (n / 1e6).toFixed(1);
    process.stderr.write(`\r▸ Downloading ${p.percentage.toFixed(0)}% (${mb(p.downloaded)}/${mb(p.total)} MB)`);
  },
});

const response = completion({
  modelId,
  history: [{ role: "user", content: "Hello!" }],
  stream: true,
});

for await (const token of response.tokenStream) {
  process.stdout.write(token);
}

void close();
```

### Provider (TypeScript)

```typescript
import { startQVACProvider } from "@qvac/sdk";

// Optional: Seed for deterministic provider identity (64-character hex string)
const seed: string | undefined = process.argv[2];
if (seed) {
  process.env["QVAC_HYPERSWARM_SEED"] = seed;
}

// Optional: Consumer public key for firewall (allow only this consumer)
const allowedConsumerPublicKey: string | undefined = process.argv[3];

const response = await startQVACProvider({
  firewall: allowedConsumerPublicKey
    ? { mode: "allow" as const, publicKeys: [allowedConsumerPublicKey] }
    : undefined,
});

console.log(`▸ Provider Public Key: ${response.publicKey}`);
console.log(`▸ Consumer command: node consumer.ts ${response.publicKey}`);

// Keep alive
process.stdin.resume();
process.on("SIGINT", () => { process.exit(0); });
```

## Notes

- Consumers do not handle reconnection automatically yet. If the provider restarts, restart the consumer.
- Cold-start DHT bootstrap on the first connect can take 15–45s; subsequent connections in the same process are sub-second.
- You can set a firewall rule to `allow`/`deny` specific consumer public keys when starting the provider.
- To make a provider identity reproducible, pass a 64-char hex seed string via `QVAC_HYPERSWARM_SEED` env var.