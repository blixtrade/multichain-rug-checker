<p align="center">
  <img src="assets/hero.png" alt="Multi-Chain Rug Checker — 16 Chains + MCP Server" width="100%">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/ethereum.png" alt="ethereum" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/bnb.png" alt="bnb" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/base.png" alt="base" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/arbitrum.png" alt="arbitrum" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/optimism.png" alt="optimism" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/polygon.png" alt="polygon" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/avalanche.png" alt="avalanche" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/robinhood.svg" alt="robinhood" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/solana.png" alt="solana" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/sui.png" alt="sui" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/ton.png" alt="ton" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/claude.svg" alt="claude" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/cursor.svg" alt="cursor" height="26">
</p>

<p align="center">
  <a href="https://github.com/blixtrade/multichain-rug-checker/stargazers"><img src="https://img.shields.io/github/stars/blixtrade/multichain-rug-checker?style=for-the-badge&logo=github&color=8b5cf6&labelColor=0b101b" alt="GitHub stars"></a>
  <a href="https://github.com/blixtrade/multichain-rug-checker/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/blixtrade/multichain-rug-checker/test.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=0b101b" alt="CI"></a>
  <img src="https://img.shields.io/badge/Dependencies-0-14f195?style=for-the-badge&logo=npm&logoColor=white&labelColor=0b101b" alt="0 Dependencies">
  <img src="https://img.shields.io/badge/MCP-Ready-8b5cf6?style=for-the-badge&logo=anthropic&logoColor=white&labelColor=0b101b" alt="MCP Ready">
  <img src="https://img.shields.io/badge/Chains-16-8b5cf6?style=for-the-badge&logo=ethereum&logoColor=white&labelColor=0b101b" alt="16 Chains">
  <img src="https://img.shields.io/badge/Node-%E2%89%A522-5FA04E?style=for-the-badge&logo=node.js&logoColor=white&labelColor=0b101b" alt="Node 22+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=0b101b" alt="MIT"></a>
</p>

<p align="center">
  <b><a href="#-quick-start">⚡ Quick Start</a></b> ·
  <b><a href="#-mcp-server">🤖 MCP Server</a></b> ·
  <b><a href="#-programmatic-api">📦 API</a></b> ·
  <b><a href="https://blixtrade.github.io">🌐 Live Web Scanner</a></b> ·  <b><a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=multichain-rug-checker">🔌 Memecoin API</a></b> ·

  <b><a href="https://github.com/blixtrade">🛠️ All 45+ Tools</a></b>
</p>

<p align="center">
  <img src="assets/demo.svg" alt="multichain-rug-checker live terminal demo" width="880">
</p>

<p align="center">
  <b>Building a bot, scanner, or AI agent?</b> <a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=multichain-rug-checker"><b>memecoinapi.com</b></a> gives you 88 hosted Solana, pump.fun &amp; multi-chain endpoints + live WebSocket + hosted MCP. &nbsp;<a href="https://memecoinapi.com/keys?utm_source=github&utm_medium=readme&utm_campaign=multichain-rug-checker"><b>Get an API key &rarr;</b></a>
</p>
---

## 🛡️ Why use Multi-Chain Rug Checker?

| Capability | What it does |
|---|---|
| 🌐 **16 Blockchains** | **Ethereum, BNB/BSC, Base, Arbitrum, Optimism, Polygon, Avalanche, Linea, Blast, Sonic, Berachain, Robinhood Chain (Mainnet & Testnet), Solana, Sui & TON** — auto-detected from address format or DexScreener |
| 🤖 **Native MCP Server** | Built-in zero-key `--mcp` server for **Claude Desktop, Cursor, Windsurf & Claude Code** (`check_token`, `batch_check_tokens`, `list_chains`) |
| 🔬 **Deep On-Chain Security** | Multi-RPC failover, EVM bytecode opcode walker (`SELFDESTRUCT`, `DELEGATECALL`, `CREATE2`), **EIP-1967 / Beacon / EIP-1822 UUPS / EIP-1167** proxy slots, named LP lockers (**PinkLock, UNCX, TeamFinance, Clanker, Burn**), Token-2022 transfer-fee & permanent-delegate traps |
| 📊 **Shareable Reports & CI** | Standalone dark `--html audit.html` reports, `--md` Markdown, `--sarif` SARIF 2.1.0 for GitHub Code Scanning, `--csv`, `--json`, `--batch-file` parallel scans, Discord `--webhook` alerts & `--fail-on <score>` exit gating |
| ⚡ **Zero Friction** | **Zero API keys · Zero runtime dependencies · Node.js 22+ · MIT Licensed** |

---

## ⚡ Quick Start

```bash
# Scan any token directly without cloning (auto-detects chain!)
npx -y github:blixtrade/multichain-rug-checker 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --chain bnb
npx -y github:blixtrade/multichain-rug-checker 0x2::sui::SUI
npx -y github:blixtrade/multichain-rug-checker EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs

# Export a standalone shareable dark HTML security report
npx -y github:blixtrade/multichain-rug-checker 0x6982508145454Ce325dDbE47a25d4ec3d2311933 --chain eth --html audit.html

# Batch scan a watchlist, emit Markdown & alert Discord when score >= 50
npx -y github:blixtrade/multichain-rug-checker --batch-file watchlist.txt --concurrency 4 --md --fail-on 50 \
  --webhook https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN
```

> 💡 **Prefer a browser?** Try the live zero-key web version at **[blixtrade.github.io](https://blixtrade.github.io)**.

---

## 🤖 MCP Server

Zero API keys required. Drop into `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "multichain-rug-checker": {
      "command": "npx",
      "args": ["-y", "github:blixtrade/multichain-rug-checker", "--mcp"]
    }
  }
}
```

| MCP Tool | Arguments | Output |
|---|---|---|
| `check_token` | `address`, optional `chain` | 0–100 risk score, taxes, proxy type, LP lock & itemized findings |
| `batch_check_tokens` | `addresses[]`, optional `chain` | Up to 10 tokens scanned in parallel, sorted highest risk first |
| `list_chains` | *(none)* | All 16 supported chains, aliases & numeric chain IDs |

---

## 📦 Programmatic API

```js
import { check, toHtml, toMarkdown, sendWebhook } from "multichain-rug-checker";

const bnb = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", { chain: "bnb" });
const ton = await check("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs");
console.log(bnb.score, bnb.verdict, bnb.taxes);
```

---

## 🔗 Blix Trade Multi-Chain Suite

| Repo | Focus |
|---|---|
| **multichain-rug-checker** *(this repo)* | 🛡️ Universal 16-chain rug scanner & MCP server |
| [**hyperliquid-mcp**](https://github.com/blixtrade/hyperliquid-mcp) | 📈 Hyperliquid 235+ perps, funding APR, L2 book & whale PnL + MCP |
| [**multichain-wallet-tracker**](https://github.com/blixtrade/multichain-wallet-tracker) | 💼 9-chain wallet net worth scanner (7 EVM parallel + Solana + TON) + MCP |
| [**multichain-token-screener**](https://github.com/blixtrade/multichain-token-screener) | 🔎 15+ chain DEX trending & pair screener + MCP |
| [**evm-gas-tracker**](https://github.com/blixtrade/evm-gas-tracker) | ⛽ 10-chain EVM EIP-1559 Gwei & USD tx cost estimator + MCP |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) · [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) · [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) · [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) · [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | 🛡️ Dedicated single-chain security scanners |

## 🔌 Hosted API & Data Feeds

Building a trading bot, dashboard, or AI agent? **[memecoinapi.com](https://memecoinapi.com/?utm_source=github&utm_medium=readme-footer&utm_campaign=multichain-rug-checker)** provides 88 hosted Solana, pump.fun, and multi-chain endpoints (token metadata, rug/safety checks, holders, bundles, snipers, wallet PnL, trending, live WebSocket & hosted MCP). **[Get an API key →](https://memecoinapi.com/keys?utm_source=github&utm_medium=readme-footer&utm_campaign=multichain-rug-checker)**

## 🧪 Contributing & License

Run offline tests with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). **MIT Licensed.**
