# Blind Relays - QVAC P2P Capabilities

Source: https://docs.qvac.tether.io/p2p-capabilities/blind-relays

## Overview

Blind relays help establish peer connections through NAT/firewalls by routing traffic through relay nodes. Use it for model downloads from the model registry and for delegated inference scenarios where peers may be behind restrictive network configurations.

## Configuration

Configure relays via QVAC config file (`qvac.config.json`, `qvac.config.js`, or `qvac.config.ts`) in your project root:

```json
{
  "swarmRelays": ["<relay-public-key-hex>", "<relay-public-key-hex>"]
}
```

You can also set the path via the `QVAC_CONFIG_PATH` env variable:

```js
process.env["QVAC_CONFIG_PATH"] = `${configDir}/qvac.config.js`;
```

The same `swarmRelays` config also applies to delegated inference (provider/consumer).

## Notes

- The examples in the docs use mock relay keys. For real deployments, use your own relay servers or trusted public relays.
- The same `swarmRelays` config applies to delegated inference (provider/consumer).