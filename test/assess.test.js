import test from "node:test";
import assert from "node:assert/strict";
import { detectAddressFormat, resolveChain } from "../lib/chains.js";
import { assess } from "../lib/assess.js";

test("detectAddressFormat classifies EVM, Solana, Sui, and TON addresses", () => {
  assert.equal(detectAddressFormat("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82"), "evm");
  assert.equal(detectAddressFormat("So11111111111111111111111111111111111111112"), "solana");
  assert.equal(detectAddressFormat("0x2::sui::SUI"), "sui");
  assert.equal(detectAddressFormat("EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs"), "ton");
  assert.equal(detectAddressFormat("invalid!!!"), null);
});

test("resolveChain maps names, aliases, and numeric chain IDs", () => {
  assert.equal(resolveChain("bnb").id, 56);
  assert.equal(resolveChain("56").key, "bsc");
  assert.equal(resolveChain("rh").id, 4663);
  assert.equal(resolveChain("rh-testnet").id, 46630);
  assert.equal(resolveChain("sol").type, "solana");
  assert.equal(resolveChain("sui").type, "sui");
  assert.equal(resolveChain("ton").type, "ton");
});

test("assess handles Solana, Sui, TON, and EVM payloads", () => {
  const sol = assess({ chainType: "solana", report: { token: { mintAuthority: "abc", freezeAuthority: null } }, pair: { dexId: "raydium", liquidity: { usd: 50000 } } });
  assert.equal(sol.score, 35);
  assert.equal(sol.verdict, "CAUTION");

  const sui = assess({ chainType: "sui", suiSec: { mintable: { value: "0" }, blacklist: { value: "0" }, contract_upgradeable: { value: "0" } }, pair: { dexId: "cetus", liquidity: { usd: 90000 } } });
  assert.equal(sui.score, 0);

  const ton = assess({ chainType: "ton", jetton: { mintable: true, admin: { address: "0:abc" }, verification: "none" }, pair: { dexId: "stonfi", liquidity: { usd: 30000 } } });
  assert.equal(ton.score, 45);

  const evm = assess({ chainType: "evm", goplus: { is_honeypot: "1" }, pair: null });
  assert.equal(evm.score, 100);
  assert.equal(evm.verdict, "HIGH RISK");
});
