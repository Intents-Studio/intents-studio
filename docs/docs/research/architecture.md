# Intent Bot Architecture

## High-Level Architecture
The application is a desktop application built with **Electron** and **React**.
This allows direct local execution of AI models while providing a rich, interactive web-based UI.

### 1. Frontend (React)
- **Chat Interface**: A message feed similar to Claude.
- **Interactive Component Renderer**: A component factory that maps specific structured intents (from the AI) to React components (e.g., `<SwapWidget />`, `<ApprovalWidget />`).
- **Wallet State Management**: Context providers managing the WDK connection state.

### 2. Main Process (Electron / Node.js)
- **QVAC Engine**: Uses `@qvac/sdk` to load and run models. Exposes IPC (Inter-Process Communication) handlers for the frontend to request AI completions.
- **P2P Capabilities**: Utilizing QVAC's blind relays or delegated inference if needed.

### 3. Solver Route
- **Solver Interface**: A dedicated route or view for Solvers. Solvers can connect their wallets and view outstanding intents broadcasted to the network.
- **Automated Execution**: Solvers can leverage the local AI to optimize routing and automatically execute profitable intents.

### 4. Payments for AI Infra
- Integrating a micro-payment channel or direct USDT transfers using WDK to pay for peer-to-peer delegated inference when running heavy models.
