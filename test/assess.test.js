import test from "node:test";
import assert from "node:assert/strict";
import { detectAddressFormat, resolveChain, CHAINS } from "../lib/chains.js";
import { assess } from "../lib/assess.js";
import { analyzeBytecode, identifyLocker, mapConcurrent } from "../lib/core.js";

test("detectAddressFormat classifies EVM, Solana, Sui, and TON addresses", () => {
  assert.equal(detectAddressFormat("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82"), "evm");
  assert.equal(detectAddressFormat("So11111111111111111111111111111111111111112"), "solana");
  assert.equal(detectAddressFormat("0x2::sui::SUI"), "sui");
  assert.equal(detectAddressFormat("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs"), "ton");
  assert.equal(detectAddressFormat("0:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"), "ton");
  assert.equal(detectAddressFormat("invalid!!!"), null);
  assert.equal(detectAddressFormat(""), null);
});

test("resolveChain maps names, aliases, and numeric chain IDs", () => {
  assert.equal(resolveChain("bnb").id, 56);
  assert.equal(resolveChain("56").key, "bsc");
  assert.equal(resolveChain("eth").id, 1);
  assert.equal(resolveChain("8453").key, "base");
  assert.equal(resolveChain("arb").id, 42161);
  assert.equal(resolveChain("abstract").id, 2741);
  assert.equal(resolveChain("abs").id, 2741);
  assert.equal(resolveChain("2741").key, "abstract");
  assert.equal(resolveChain("unichain").id, 130);
  assert.equal(resolveChain("uni").id, 130);
  assert.equal(resolveChain("130").key, "unichain");
  assert.equal(resolveChain("monad").id, 143);
  assert.equal(resolveChain("mon").id, 143);
  assert.equal(resolveChain("143").key, "monad");
  assert.equal(resolveChain("hyperevm").id, 999);
  assert.equal(resolveChain("hype").id, 999);
  assert.equal(resolveChain("hyper").id, 999);
  assert.equal(resolveChain("999").key, "hyperevm");
  assert.equal(resolveChain("rh").id, 4663);
  assert.equal(resolveChain("rh-testnet").id, 46630);
  assert.equal(resolveChain("sol").type, "solana");
  assert.equal(resolveChain("sui").type, "sui");
  assert.equal(resolveChain("ton").type, "ton");
  assert.equal(resolveChain("nope"), null);
  assert.ok(CHAINS.ethereum.rpcs.length >= 2, "Ethereum has multi-RPC failover");
  assert.ok(CHAINS.bsc.rpcs.length >= 2, "BSC has multi-RPC failover");
  assert.ok(CHAINS.base.rpcs.length >= 2, "Base has multi-RPC failover");
});

test("analyzeBytecode detects EIP-1167 minimal proxy target and ignores PUSH data bytes", () => {
  const target = "1111111111111111111111111111111111111111";
  const clone = `0x363d3d373d3d3d363d73${target}5af43d82803e903d91602b57fd5bf3`;
  const res = analyzeBytecode(clone);
  assert.equal(res.isContract, true);
  assert.equal(res.isMinimalProxy, true);
  assert.equal(res.minimalProxyTarget, `0x${target}`);
  assert.equal(res.hasDelegateCall, true);

  // PUSH32 containing 0xff and 0xf4 bytes should NOT trigger SELFDESTRUCT/DELEGATECALL
  const push32Safe = "0x7f" + "ff".repeat(32) + "00";
  const safeRes = analyzeBytecode(push32Safe);
  assert.equal(safeRes.hasSelfDestruct, false);
  assert.equal(safeRes.hasDelegateCall, false);

  // Real PUSH4 mint(address,uint256) selector + real SELFDESTRUCT + CREATE2
  const risky = "0x6340c10f19638456cb59f5ff";
  const riskyRes = analyzeBytecode(risky);
  assert.equal(riskyRes.hasSelfDestruct, true);
  assert.equal(riskyRes.hasCreate2, true);
  assert.deepEqual(riskyRes.selectors.map((s) => s.key), ["mint", "pause"]);
});

test("identifyLocker recognizes known EVM LP lockers and burn addresses", () => {
  assert.match(identifyLocker("0x000000000000000000000000000000000000dEaD"), /Burn/);
  assert.equal(identifyLocker("0x407993575c91ce7643a4d4ccacc9a98c36ee1bbe"), "PinkLock V2");
  assert.equal(identifyLocker("0x663a5c229c09b049e36dcc11a9b0d4a8eb9db214"), "UNCX / Unicrypt V2");
  assert.equal(identifyLocker("0x0000000000000000000000000000000000001234", "TeamFinance Vault"), "TeamFinance");
  assert.equal(identifyLocker("0x0000000000000000000000000000000000001234", "Random EOA"), null);
});

test("assess handles Solana including Token-2022 transfer fee and permanent delegate traps", () => {
  const sol = assess({
    chainType: "solana",
    report: {
      token: { mintAuthority: "abc", freezeAuthority: null },
      tokenMeta: { mutable: true },
      transferFee: { pct: 6.5 },
      risks: [{ name: "Permanent Delegate enabled" }],
      graphInsidersDetected: 4,
    },
    pair: { dexId: "raydium", liquidity: { usd: 50000 } },
  });
  assert.equal(sol.score, 100);
  assert.equal(sol.verdict, "HIGH RISK");
  assert.ok(sol.findings.some((f) => /Token-2022 transfer fee/.test(f.title)));
  assert.ok(sol.findings.some((f) => /permanent delegate/i.test(f.title)));
});

test("assess handles Sui and TON payloads", () => {
  const sui = assess({
    chainType: "sui",
    suiSec: { mintable: { value: "0" }, blacklist: { value: "0" }, contract_upgradeable: { value: "0" } },
    pair: { dexId: "cetus", liquidity: { usd: 90000 } },
  });
  assert.equal(sui.score, 0);
  assert.equal(sui.verdict, "LOW RISK");

  const ton = assess({
    chainType: "ton",
    jetton: { mintable: true, admin: { address: "0:abc1234567890abcdef" }, verification: "none" },
    pair: { dexId: "stonfi", liquidity: { usd: 30000 } },
  });
  assert.equal(ton.score, 45);
  assert.equal(ton.verdict, "CAUTION");
});

test("assess suppresses blacklist/pause warnings when EVM ownership is safely renounced", () => {
  const res = assess({
    chain: "ethereum",
    chainType: "evm",
    goplus: {
      is_open_source: "1",
      is_honeypot: "0",
      is_mintable: "0",
      is_blacklisted: "1",
      transfer_pausable: "1",
      owner_address: "0x0000000000000000000000000000000000000000",
      can_take_back_ownership: "0",
      hidden_owner: "0",
      lp_holders: [{ address: "0x407993575c91ce7643a4d4ccacc9a98c36ee1bbe", percent: "0.95", is_locked: 1 }],
    },
    pair: { dexId: "uniswap", liquidity: { usd: 120000 }, fdv: 500000, txns: { h24: { buys: 50, sells: 45 } } },
  });
  assert.equal(res.score, 0);
  assert.equal(res.verdict, "LOW RISK");
  assert.ok(res.findings.some((f) => /PinkLock V2/.test(f.title)));
});

test("assess flags gas-griefing honeypots, thin FDV/liquidity ratio, and zero-sell traps", () => {
  const res = assess({
    chain: "bsc",
    chainType: "evm",
    goplus: { is_open_source: "1", is_honeypot: "0" },
    honeypot: {
      simulationSuccess: true,
      honeypotResult: { isHoneypot: false },
      simulationResult: { buyTax: 2, sellTax: 15, buyGas: 120000, sellGas: 600000 },
    },
    pair: {
      dexId: "four.meme",
      liquidity: { usd: 12000 },
      fdv: 1500000,
      txns: { h24: { buys: 65, sells: 0 } },
    },
  });
  assert.equal(res.score, 100);
  assert.ok(res.findings.some((f) => /High sell gas anomaly/.test(f.title)));
  assert.ok(res.findings.some((f) => /Thin float ratio/.test(f.title)));
  assert.ok(res.findings.some((f) => /Four\.meme/.test(f.title)));
  assert.ok(res.findings.some((f) => /Nobody has sold/.test(f.title)));
});

test("assess handles EVM honeypot and EIP-1967 proxy labeling", () => {
  const res = assess({
    chainType: "evm",
    goplus: { is_honeypot: "1" },
    onChain: { proxyType: "EIP-1967", proxyImplementation: "0x1111111111111111111111111111111111111111" },
    pair: null,
  });
  assert.equal(res.score, 100);
  assert.equal(res.verdict, "HIGH RISK");
  assert.ok(res.findings.some((f) => f.title.includes("EIP-1967")));
});

test("mapConcurrent preserves order under bounded concurrency", async () => {
  const out = await mapConcurrent([30, 5, 15, 1], 2, async (ms, i) => {
    await new Promise((r) => setTimeout(r, ms));
    return `${i}:${ms}`;
  });
  assert.deepEqual(out, ["0:30", "1:5", "2:15", "3:1"]);
});
