### Post #004 — Electron Cash Plugin: Native Desktop Swaps
- **Date:** TBD
- **Type:** Technical Update
- **Status:** 📝 Draft

**Content:**

Desktop users, we haven't forgotten about you. 💻🟢

We are actively developing the BCH Intents Electron Cash Plugin. This brings native, trustless intent-swaps directly to the most powerful desktop wallet in the BCH ecosystem.

**The Architecture:**
We're using a PyQt5 `QWebEngineView` bridged to Python via `QWebChannel`. What does that mean? 
It means any dApp built with our `@bch-intents/sdk-wallet-adapter` will automatically detect and connect to Electron Cash. 

No extra code for developers. Native desktop security for users. 

Full technical breakdown coming soon to the docs! 🛠️
