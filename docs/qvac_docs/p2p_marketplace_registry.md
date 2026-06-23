# QVAC P2P Marketplace Registry

## The Problem with Hyperswarm DHT Discovery

QVAC utilizes the **Hyperswarm DHT** to facilitate peer-to-peer (P2P) delegated inference. While Hyperswarm is highly effective at NAT traversal and establishing direct, firewall-busting connections between nodes, **it does not support topic-based network discovery** (like traditional BitTorrent networks). 

As explicitly stated in the QVAC documentation:
> *"Connectivity is direct: the consumer opens a `dht.connect(providerPublicKey)` connection straight to the provider — there is no topic or discovery phase."*

This means you cannot "scan" the QVAC network to find nodes hosting a specific LLM. A consumer *must* know the exact 64-character public key of the provider they wish to connect to.

## The Intents Protocol Solution: A Decentralized Registry

To build a true marketplace where users can discover providers and compare token prices, the **Intents Protocol Agent** implements a custom Registry Layer on top of the QVAC base layer.

### Architecture Overview

1. **Provider Bootstrapping:**
   - A user opts to host a model (e.g., `Llama-3.2-1B`) and clicks "Start Provider".
   - The app calls `startQVACProvider()` from the SDK, which binds to a port and generates a unique, deterministic 64-character public key for that session.
   - The app takes this `[PublicKey, ModelID, Price/Token]` and publishes it to the Intents Protocol Registry.

2. **The Registry Layer:**
   - The registry acts as the "discovery phonebook" for the network.
   - Depending on the deployment phase, this registry can be:
     - **Phase 1 (Mock/Local):** A `marketplace-listings.json` file shared across instances.
     - **Phase 2 (Federated):** A centralized Web2 server API aggregating node advertisements.
     - **Phase 3 (Decentralized):** An on-chain Smart Contract (e.g., on Movement or Solana) where providers stake tokens to register their active public keys.

3. **Consumer Connection Flow:**
   - A consumer opens the "Models" tab in the Desktop App.
   - The UI queries the Registry (not QVAC) to fetch all active providers.
   - The user selects a provider and clicks "Connect".
   - The app extracts the public key from the registry data and executes the direct P2P connection:
     ```typescript
     const modelId = await loadModel({
       modelSrc: 'Llama-3.2-1B',
       delegate: {
         providerPublicKey: '<registry_fetched_public_key>',
         timeout: 60000
       }
     });
     ```

### Important Considerations

- **Stale Nodes:** Providers may go offline without deregistering. Consumers should configure the `fallbackToLocal: true` or `timeout: 60000` parameters in the `delegate` object to fail gracefully if a registry entry is stale.
- **Firewalls:** Providers can set `firewall` options in `startQVACProvider()` to only accept connections from consumers who have pre-paid or registered through the Intents Protocol smart contract.
