# Multi-Chain Rug Checker & MCP Server (16 Chains)

Universal, **zero-dependency, zero-API-key** rug pull & honeypot scanner + **native MCP server** for **16 blockchains**: **Ethereum, BNB Smart Chain (BSC), Base, Arbitrum, Optimism, Polygon, Avalanche, Linea, Blast, Sonic, Berachain, Robinhood Chain (Mainnet & Testnet), Solana, Sui, and TON**.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/multichain-rug-checker?style=flat&color=8b5cf6)](https://github.com/blixtrade/multichain-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) ![MCP Ready](https://img.shields.io/badge/MCP-ready-7c3aed) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/multichain-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/multichain-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="multichain-rug-checker terminal demo" width="820">
</p>

## Why use this?

- **Zero API keys, zero runtime dependencies** — runs straight on Node.js 22+ built-in `fetch`.
- **16 chains with auto-detection** — paste an EVM `0x…`, Solana base58, Sui `0x…::mod::Type`, or TON `EQ…` address.
- **Built-in MCP server (`--mcp`)** — give **Claude Desktop, Cursor, Windsurf, or Claude Code** instant multi-chain rug checking (`check_token`, `batch_check_tokens`, `list_chains`).
- **Multi-RPC failover + direct bytecode inspection** — disassembles EVM opcodes (`SELFDESTRUCT`, `DELEGATECALL`, `CREATE2`), checks **EIP-1967, EIP-1967 Beacon, EIP-1822 UUPS & EIP-1167 minimal proxy** slots, detects gas-griefing honeypots, Token-2022 transfer fees / permanent delegates, and named LP lockers (PinkLock, UNCX, TeamFinance, Clanker, Burn).
- **CI, bot & team ready** — `--batch-file` parallel scanning, `--json`, `--csv`, `--md`, standalone dark `--html audit.html` reports, `--webhook` Discord alerts, and `--fail-on <score>` exit code `2` gating.

---

## Supported chains (16)

| Chain | Aliases / Chain ID | Data sources & checks |
|---|---|---|
| **Ethereum** | `eth`, `1` | GoPlus + Honeypot.is + DexScreener + multi-RPC bytecode/proxy |
| **BNB Smart Chain** | `bnb`, `bsc`, `56` | GoPlus + Honeypot.is + DexScreener + multi-RPC + Four.meme |
| **Base** | `base`, `8453` | GoPlus + Honeypot.is + DexScreener + multi-RPC + Clanker/Virtuals |
| **Arbitrum** | `arb`, `42161` | GoPlus + DexScreener + multi-RPC bytecode/proxy |
| **Optimism** | `op`, `10` | GoPlus + DexScreener + multi-RPC bytecode/proxy |
| **Polygon** | `matic`, `pol`, `137` | GoPlus + DexScreener + multi-RPC bytecode/proxy |
| **Avalanche** | `avax`, `43114` | GoPlus + DexScreener + multi-RPC bytecode/proxy |
| **Linea / Blast / Sonic / Berachain** | `linea`, `blast`, `sonic`, `bera` | GoPlus + DexScreener + multi-RPC bytecode/proxy |
| **Robinhood Chain** | `robinhood`, `rh`, `4663` & `rh-testnet` (`46630`) | Direct RPC bytecode + EIP-1967/Beacon/UUPS + Blockscout + DexScreener |
| **Solana** | `sol` | RugCheck (authorities, Token-2022 traps, insiders, holders) + DexScreener |
| **Sui** | `sui` | GoPlus Sui (TreasuryCap, DenyList, UpgradeCap) + DexScreener |
| **TON** | `ton` | TonAPI Jettons (mintable, admin, blacklist) + DexScreener |

---

## Quick start (CLI)

Requires **Node.js 22+**.

```bash
# Run directly from GitHub without cloning
npx -y github:blixtrade/multichain-rug-checker 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --chain bnb

# Or install locally
npm install -g github:blixtrade/multichain-rug-checker

# Auto-detect chain (EVM via DexScreener, Solana, Sui, TON by address format)
rug-scan 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82
rug-scan 0x2::sui::SUI
rug-scan EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs

# Generate a standalone shareable dark HTML security report
rug-scan 0x6982508145454Ce325dDbE47a25d4ec3d2311933 --chain eth --html report.html

# Batch scan a watchlist with Markdown output + Discord alert + CI exit code 2
rug-scan --batch-file watchlist.txt --concurrency 4 --md --fail-on 50 \
  --webhook https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN
```

---

## Use as an MCP Server (Claude Desktop / Cursor / Claude Code)

Zero API keys required. Add to your MCP config (`claude_desktop_config.json` or `.cursor/mcp.json`):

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

Exposed MCP tools:
- **`check_token`** (`address`, optional `chain`) — full 0–100 risk score, taxes, proxy type, LP lock, and findings
- **`batch_check_tokens`** (`addresses[]`, optional `chain`) — parallel scan of up to 10 tokens sorted highest-risk first
- **`list_chains`** — returns all 16 supported chains, aliases, and chain IDs

---

## Programmatic API (ESM + TypeScript)

```js
import { check, toMarkdown, toHtml, sendWebhook } from "multichain-rug-checker";

const bnb = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", { chain: "bnb" });
const rh = await check("0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02", { chain: "rh-testnet" });
const ton = await check("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs");

console.log(bnb.score, bnb.verdict, bnb.taxes);
const html = toHtml([bnb, rh, ton]);
const md = toMarkdown([bnb, rh, ton]);
```

---

## CLI options

| Flag | Description |
|---|---|
| `--chain <name>` | Explicit chain name, alias, or chain ID (auto-detected if omitted) |
| `--batch-file <path>` | Read addresses from file (one per line, blank lines and `#` comments ignored) |
| `--concurrency <1-10>` | Parallel scan workers for multi-token batches (default `3`) |
| `--list-chains` | Print all 16 supported chains, IDs, and aliases |
| `--rpc <url>` | Override default multi-RPC failover pool |
| `--json` | Structured JSON output |
| `--csv` | RFC 4180 CSV summary table |
| `--md` | GitHub/PR/Discord-ready Markdown audit report |
| `--html <path>` | Write standalone dark HTML audit report (use `-` for stdout) |
| `--webhook <url>` | POST Discord embed or JSON alert when any token scores `>= --fail-on` |
| `--fail-on <0-100>` | Exit code `2` if any scanned token scores `>= n` (default `60`) |
| `--mcp` | Start zero-key MCP stdio server (`JSON-RPC 2.0`) |
| `--version`, `-v` | Print package version |
| `--help`, `-h` | Show help |

---

## Risk Scoring Rubric (0–100)

| Score | Verdict | Typical triggers |
|---|---|---|
| **0–24** | `LOW RISK` | Verified open source, renounced ownership, low/0% taxes, locked/burned LP, healthy liquidity |
| **25–59** | `CAUTION` | Active owner, thin liquidity (`<$25k`), high FDV/liquidity ratio (`>=50×`), moderate tax, proxy/pausable |
| **60–100** | `HIGH RISK` | Honeypot / failed sell sim (`+100`), extreme sell tax `>=25%` (`+45`), owner balance hijack (`+40`), `SELFDESTRUCT` (`+35`), mintable (`+25–35`), Token-2022 permanent delegate (`+40`), zero sells in 24h (`+40`) |

---

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot and rug scanner + MCP |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner + MCP |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Virtuals, Aerodrome & Uniswap rug scanner + MCP |
| [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner + MCP |
| **multichain-rug-checker** *(this repo)* | Universal 16-chain rug scanner & zero-key MCP server |

## Contributing & License

Offline tests run with zero network calls: `npm test`. PRs and new chain/locker detectors are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). MIT Licensed.
