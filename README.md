# Multi-Chain Rug Checker (All Chains)

Universal, zero-dependency rug pull and honeypot scanner covering **15+ blockchains** in one CLI and Node.js library: **Ethereum, BNB Smart Chain (BSC), Base, Arbitrum, Optimism, Polygon, Avalanche, Linea, Blast, Sonic, Berachain, Robinhood Chain (Mainnet & Testnet), Solana, Sui, and TON**.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/multichain-rug-checker?style=flat&color=8b5cf6)](https://github.com/blixtrade/multichain-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/multichain-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/multichain-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="multichain-rug-checker terminal demo" width="820">
</p>

## Supported chains

| Chain | Aliases / Chain ID | Data sources |
|---|---|---|
| **Ethereum** | `eth`, `1` | GoPlus + Honeypot.is + DexScreener + RPC |
| **BNB Smart Chain** | `bnb`, `bsc`, `56` | GoPlus + Honeypot.is + DexScreener + RPC |
| **Base** | `base`, `8453` | GoPlus + Honeypot.is + DexScreener + RPC |
| **Arbitrum** | `arb`, `42161` | GoPlus + DexScreener + RPC |
| **Optimism** | `op`, `10` | GoPlus + DexScreener + RPC |
| **Polygon** | `matic`, `pol`, `137` | GoPlus + DexScreener + RPC |
| **Avalanche** | `avax`, `43114` | GoPlus + DexScreener + RPC |
| **Linea / Blast / Sonic / Berachain** | `linea`, `blast`, `sonic`, `bera` | GoPlus + DexScreener + RPC |
| **Robinhood Chain** | `robinhood`, `rh`, `4663` & `rh-testnet` (`46630`) | Direct RPC bytecode + EIP-1967 proxy + Blockscout + DexScreener |
| **Solana** | `sol` | RugCheck + DexScreener |
| **Sui** | `sui` | GoPlus Sui + DexScreener |
| **TON** | `ton` | TonAPI Jettons + DexScreener |

## Quick start

```bash
git clone https://github.com/blixtrade/multichain-rug-checker.git
cd multichain-rug-checker

# Auto-detect chain from address or DexScreener
node bin/rug-scan.js 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82
node bin/rug-scan.js 0x2::sui::SUI
node bin/rug-scan.js EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs

# Or specify chain explicitly (including Robinhood Chain!)
node bin/rug-scan.js 0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02 --chain rh-testnet
node bin/rug-scan.js --list-chains
```

## Programmatic API

```js
import { check } from "multichain-rug-checker";

const bnb = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", { chain: "bnb" });
const rh = await check("0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02", { chain: "rh-testnet" });
const ton = await check("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs");
```

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot and rug scanner |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Aerodrome & Uniswap rug scanner |
| [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner |
| **multichain-rug-checker** *(this repo)* | Universal 15-chain rug scanner (ETH, BNB, Base, Arbitrum, Polygon, Avalanche, Robinhood, Solana, Sui, TON & more) |

