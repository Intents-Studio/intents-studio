# QVAC Integration Research

## Overview
QVAC is a local AI SDK by Tether that allows running LLMs directly on the user's device without central points of failure. This completely private, offline-first approach fits perfectly with a decentralized intent bot.

## SDK Usage
The primary interaction with QVAC is through the `@qvac/sdk` package. 
Key functionalities:
- `loadModel`: Loads a local model or fetches via P2P.
- `completion`: Executes a text generation or chat completion request.
- `unloadModel`: Frees up system resources.

## Applying to the Intent Bot
1. **Agentic Loop**: The local AI acts as the reasoning engine for the intent bot. We will feed user prompts into the QVAC model.
2. **Tool Calling & Interactive UI**: To achieve an interface similar to Claude Code or standard agent chats, we will prompt the QVAC model to return structured data (e.g., JSON) alongside its text response. The structured data will dictate which interactive UI components to render.
3. **Electron Framework**: Given QVAC's local nature, wrapping the application in Electron ensures we have full access to local system resources and hardware acceleration (Vulkan/Metal) to run the models efficiently.
