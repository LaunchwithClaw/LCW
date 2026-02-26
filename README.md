<p align="center">
  <img src="public/assets/banner.svg" alt="LaunchwithClaw" width="100%">
</p>

<h1 align="center">🦞 LaunchwithClaw</h1>

<p align="center">
  <strong>Solana Token Launcher on Meteora Dynamic Bonding Curves</strong><br>
  <code>$LWC</code> · Custom Curves · Anti-Rug · 100% LP Lock · Flywheel Revenue Model
</p>

<p align="center">
  <a href="https://x.com/LaunchwithClaw"><img src="https://img.shields.io/badge/Twitter-@LaunchwithClaw-1DA1F2?style=flat-square&logo=twitter" alt="Twitter"></a>
  <img src="https://img.shields.io/badge/version-2026.2.25-ff4422?style=flat-square" alt="Version">
  <img src="https://img.shields.io/badge/Solana-Mainnet-9945FF?style=flat-square&logo=solana" alt="Solana">
  <img src="https://img.shields.io/badge/LP-100%25%20Locked-22ff88?style=flat-square" alt="LP Lock">
</p>

---

## What is LaunchwithClaw?

LaunchwithClaw is a Solana token launcher that lets anyone deploy tokens on **Meteora Dynamic Bonding Curves** with configurable parameters — bonding curve shape, trading fees, decay schedules — while enforcing anti-rug protections on every single launch.

Every token launched generates trading fees, and **all partner fees flow to $LWC holders and shareholders** through the Flywheel model.

### $LWC Contract Address

```
CCXohjYwf7jVCee73wq1wTQE2TSdKBXcMa4e7JoiCLAW
```

---

## ↻ The Flywheel — How Revenue Works

<p align="center">
  <img src="public/assets/flywheel-diagram.svg" alt="Flywheel Diagram" width="100%">
</p>

LaunchwithClaw generates revenue from **every token ever launched** through the platform, forever. Here's how:

### Revenue Streams

| Source | How It Works | Who Gets It |
|--------|-------------|-------------|
| **Trading Fees** | During bonding curve phase, every buy/sell is taxed (0.25%–99% configurable). Protocol takes 20% for Meteora, remaining 80% split 50/50. | **50% → $LWC holders** |
| **Graduation Fee** | When a token's curve fills and it migrates to DAMM v2 pool, a 5% migration fee is taken from pool SOL. 50% goes to partner. | **50% of 5% → $LWC holders** |
| **Post-Grad Fees** | After graduation, the DAMM v2 pool charges ongoing trading fees (0.3%). Partner fee claimer continues collecting. | **Partner share → $LWC holders** |
| **Pool Creation Fee** | Optional SOL fee per launch (configurable 0–100 SOL). | **100% → Platform** |
| **Locked LP Fees** | 100% LP permanently locked — locked positions generate fees claimable by partner. | **Partner share → $LWC holders** |

### The Flywheel Effect

```
More tokens launched
    → More trading volume across all pools
        → More fees generated (trading + graduation + post-grad)
            → More revenue distributed to $LWC holders
                → $LWC value increases
                    → More demand to launch on LaunchwithClaw
                        → More tokens launched ↻
```

**This is a compounding flywheel.** Every new token launched creates a permanent revenue stream that benefits all $LWC holders.

### Fee Flow Detail

```
Trade on Bonding Curve
    │
    ├── 20% → Meteora Protocol (hardcoded on-chain)
    │
    └── 80% → Split:
            ├── 50% → Token Creator
            └── 50% → LaunchwithClaw (Partner)
                        │
                        └── Distributed to $LWC holders & shareholders
```

### What's Enforced On-Chain (Cannot Be Changed)

| Rule | Value | Why |
|------|-------|-----|
| Partner fee split | **50%** of trading fees | Revenue for $LWC holders |
| LP Lock | **100% permanently locked** | Anti-rug protection |
| Migration target | **DAMM v2** | Modern, supports ongoing fees |
| Metadata authority | **Partner (LaunchwithClaw)** | Control token info |
| Fee claimer | **LaunchwithClaw wallet** | Fees route to platform |
| Min lock after 24h | **10% minimum** | On-chain enforcement |

---

## Features

### 🦞 Custom Bonding Curves

Configure every aspect of your token's bonding curve:

- **Market Cap Targets**: Set initial and graduation market caps ($1K–$10M)
- **Fee Schedules**: Starting/ending fee with linear or exponential decay
- **Dynamic Fees**: Volatility-based fee adjustment
- **Token Type**: SPL Token or Token 2022
- **Total Supply**: Fully customizable

### Launch Presets

| Preset | Initial MCap | Graduation | Fee | Decay |
|--------|-------------|------------|-----|-------|
| 🔥 Degen | $5K | $50K | 1% flat | None |
| 🦞 Standard | $10K | $100K | 2% → 1% | 1 hour |
| 💎 Premium | $30K | $300K | 3% → 0.5% | 6 hours |
| 🐋 Whale | $50K | $500K | 5% → 1% | 12 hours |

### 🔒 Anti-Rug Protection

- 100% LP permanently locked on every launch — no exceptions
- On-chain enforcement via Meteora's `MIN_LOCKED_LIQUIDITY_BPS`
- Partner holds metadata authority (prevents scam changes)
- Vanity keypair system for memorable token addresses

### ⚡ AI Console (CLAW)

Built-in AI assistant powered by OpenClaw models:
- Chat with CLAW for help configuring launches
- Slash commands: `/help`, `/models`, `/skills`, `/launch`, `/launched`
- Streaming responses with code highlighting
- Web search integration

### 📊 Live Token Tracking

- Real-time price, market cap, liquidity data from Jupiter
- 7-day price change tracking
- Bonding curve progress bar
- Holder count and graduation status
- Paginated grid (10 tokens per page)

---

## Quick Start

### Prerequisites

- Node.js 18+
- Solana wallet with SOL for deployments
- Pinata account for IPFS uploads
- xAI API key (for AI console)

### 1. Clone & Install

```bash
git clone https://github.com/LaunchwithClaw/launchwithclaw.git
cd launchwithclaw
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# AI Console
GROK_API_KEY=xai-your-key-here
GROK_BASE_URL=https://api.x.ai/v1
GROK_MODEL=grok-3-fast

# Solana Launcher
WALLET_SECRET=your-wallet-base58-secret-key
PINATA_JWT=your-pinata-jwt
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

# Server
PORT=8080
```

### 3. Add Vanity Keypairs

Generate vanity Solana keypairs and save them as JSON files:

```bash
mkdir -p vanity
# Each file should contain a Uint8Array JSON of the secret key
# Example: [123,45,67,...] (64 bytes)
```

You can use [Solana Keygen](https://docs.solanalabs.com/cli/wallets/file-system) or grind tools to generate vanity addresses.

### 4. Add Config (Optional)

For simple mode, create `configs.json` with pre-made Meteora DBC config addresses:

```json
{
  "SOL": "Fi3m4qx1JA5oaKzXAMRdULaW1K1creatWm1HCVh6GfFJ"
}
```

### 5. Run

```bash
npm start
# or
node server.js
```

Visit `http://localhost:8080`

---

## Deploy to Production

### Render

This repo includes `render.yaml` for one-click deploy:

1. Fork this repo
2. Connect to [Render](https://render.com)
3. Create Web Service → select repo
4. Set environment variables in Render dashboard
5. Attach a 1GB disk at `/data`
6. Deploy

### Docker

```bash
docker build -t launchwithclaw .
docker run -p 8080:8080 \
  -e GROK_API_KEY=your-key \
  -e WALLET_SECRET=your-secret \
  -e PINATA_JWT=your-jwt \
  -v lwc-data:/data \
  launchwithclaw
```

---

## Architecture

```
launchwithclaw/
├── server.js              # Express + WebSocket server
│   ├── Config Builder     # buildLaunchConfig() — generates on-chain configs
│   ├── Launch Engine      # Queue system → createPool() / createConfigAndPool()
│   ├── Jupiter Proxy      # /api/token-info/* — token data
│   ├── Flywheel API       # /api/flywheel — $LWC live data
│   ├── Chat API           # WebSocket streaming + system prompt (CLAW)
│   └── Launch Queue       # Sequential processing with status broadcasting
├── public/
│   ├── index.html         # Single-page app (no framework)
│   │   ├── Home           # Landing page + Flywheel explainer
│   │   ├── Console        # AI chat with slash commands
│   │   ├── Launch         # 4-step wizard (Token → Curve → Review → Deploy)
│   │   ├── Launched       # Token grid with Jupiter data + $LWC flywheel card
│   │   └── Skills         # Capability list
│   └── assets/
│       ├── logo.svg       # Main claw logo
│       ├── logo-icon.svg  # Square icon (512x512)
│       ├── favicon.svg    # Browser tab icon
│       ├── banner.svg     # GitHub/social banner
│       ├── og-image.svg   # Open Graph image (1200x630)
│       └── flywheel-diagram.svg  # Fee flow diagram
├── package.json
├── .env.example
├── render.yaml            # Render deployment config
├── Dockerfile
├── LICENSE
└── README.md
```

### Key SDK Functions Used

| Function | Purpose |
|----------|---------|
| `buildCurveWithMarketCap()` | Generate config from market cap targets |
| `validateConfigParameters()` | Validate before on-chain submission |
| `client.partner.createConfigAndPool()` | Create config + pool in one tx (custom mode) |
| `client.pool.createPool()` | Create pool with existing config (simple mode) |

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Server status, version, launcher readiness |
| GET | `/api/flywheel` | Live $LWC token data from Jupiter |
| GET | `/api/skills` | List available skills |
| GET | `/api/models` | List OpenClaw models |
| GET | `/api/commands` | List slash commands |
| GET | `/api/launch/presets` | Curve preset configurations |
| GET | `/api/launch/history` | Launched tokens list |
| GET | `/api/launch/status` | Queue status + keypair count |
| POST | `/api/launch/submit` | Submit new launch job |
| GET | `/api/launch/job/:id` | Check job status |
| GET | `/api/token-info/:mint` | Single token data (Jupiter) |
| POST | `/api/token-info/batch` | Batch token data (Jupiter) |
| POST | `/api/chat` | Chat completion (REST) |
| WS | `/ws` | Streaming chat + launch status updates |

---

## Error Handling

Every error is surfaced to the user with a clear message:

- **Validation**: Name/symbol too long, invalid URLs, missing fields
- **Config**: Invalid market caps, fee ranges, config validation failures
- **Blockchain**: Insufficient SOL, blockhash expired, simulation failures
- **Network**: Jupiter API unavailable, RPC timeouts
- **Server**: Missing env vars, no keypairs, disk full

All errors appear as toast notifications in the UI and are logged server-side.

---

## Security

- Private keys never leave the server
- WALLET_SECRET stored in env vars only
- Vanity keypairs used once then moved to `used/` folder
- No client-side signing — all transactions built and signed server-side
- CORS not enabled by default (same-origin only)
- Rate limiting recommended via reverse proxy (nginx, Cloudflare)

---

## Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push (`git push origin feature/amazing`)
5. Open a Pull Request

---

## Links

- **Twitter/X**: [@LaunchwithClaw](https://x.com/LaunchwithClaw)
- **$LWC Token**: `CCXohjYwf7jVCee73wq1wTQE2TSdKBXcMa4e7JoiCLAW`
- **Jupiter**: [Buy $LWC](https://jup.ag/swap/SOL-CCXohjYwf7jVCee73wq1wTQE2TSdKBXcMa4e7JoiCLAW)
- **Solscan**: [View Token](https://solscan.io/token/CCXohjYwf7jVCee73wq1wTQE2TSdKBXcMa4e7JoiCLAW)

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

<p align="center">
  <img src="public/assets/logo.svg" alt="Claw" width="60"><br>
  <strong>Built by the Claw. For the people.</strong><br>
  <sub>Every launch feeds the flywheel. 🦞</sub>
</p>
