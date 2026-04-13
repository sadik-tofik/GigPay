# GigPay — Decentralized Micro-Task Platform

[![Stellar](https://img.shields.io/badge/Stellar-Blockchain-blue)](https://stellar.org)
[![Oxlo AI](https://img.shields.io/badge/AI-Verification-green)](https://oxlo.ai)

GigPay is a decentralized platform that connects workers with micro-tasks, ensuring instant, secure payments via the Stellar network. What sets GigPay apart is its **AI-Powered Task Verification**, using Oxlo's advanced agents to automatically verify task completion before releasing funds from escrow.

## 🚀 Features

-   **Instant Settlements:** Automated payments in USDC via Stellar smart contracts (escrows).
-   **AI Verification:** Leverages Oxlo.ai (Llama 3 / GPT-4) to verify proof-of-work (e.g., text analysis, image recognition, code review).
-   **Low Fees:** Built on Stellar for near-zero transaction costs.
-   **No-Trust Escrow:** Funds are held securely and released only upon successful verification.

## 🛠 Tech Stack

-   **Frontend:** Next.js, React, Tailwind CSS, Lucide React.
-   **Backend:** Node.js, Express.
-   **Blockchain:** Stellar SDK (Horizon).
-   **AI Intelligence:** Oxlo.ai Multi-modal Agent Pipeline.

## 📦 Project Structure

```text
gigpay/
├── frontend/     # Next.js web application
├── server/       # Node.js Express API & AI Agents
├── scripts/      # Automation & setup utilities
└── package.json  # Workspace configuration
```

## ⚙️ Setup Instructions

### 1. Prerequisites
-   Node.js v18+
-   pnpm (`npm install -g pnpm`)

### 2. Installation
```bash
pnpm install
```

### 3. Wallet & Environment Setup
Run the automated setup script to generate a platform wallet and initialize environment variables:
```bash
node scripts/setup.js
```
This will:
-   Generate a new Stellar testnet keypair.
-   Fund the wallet via Friendbot.
-   Set up USDC trustlines.
-   Sync `.env` files across the workspace.

### 4. Configuration
Add your API keys to the root `.env` file:
-   `OXLO_API_KEY`: Get from [Oxlo.ai](https://oxlo.ai)
-   `ANTHROPIC_API_KEY`: (Optional) For advanced agent features.

## 💻 Running Locally

Start both the server and frontend concurrently:
```bash
pnpm dev
```
-   Frontend: `http://localhost:3000`
-   Server: `http://localhost:3001`

## 🚢 Deployment

### Frontend (Vercel)
-   **Root Directory:** `frontend`
-   **Build Command:** `next build`
-   **Output Directory:** `.next`

### Backend (Render / Railway)
-   **Root Directory:** `server`
-   **Build Command:** `npm install`
-   **Start Command:** `npm start`

---
*Built for the Stellar Hacks: Agents Hackathon.*
