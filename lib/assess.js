import { DEAD_ADDRS, getJson, inspectEvmOnChain } from "./core.js";
import { CHAINS, detectAddressFormat, resolveChain } from "./chains.js";

/** Auto-detect chain for an address (or validate explicit --chain). */
export async function detectChain(address, chainHint) {
  if (chainHint) {
    const ch = resolveChain(chainHint);
    if (!ch) throw new Error(`Unknown chain "${chainHint}". Run --list-chains to see supported chains.`);
    return ch;
  }
  const fmt = detectAddressFormat(address);
  if (fmt === "solana") return CHAINS.solana;
  if (fmt === "sui") return CHAINS.sui;
  if (fmt === "ton") return CHAINS.ton;
  if (fmt === "evm") {
    // Auto-resolve EVM chain from DexScreener deepest pool
    try {
      const ds = await getJson(`https://api.dexscreener.com/latest/dex/tokens/${address}`, { retries: 1, timeout: 10000 });
      const pairs = Array.isArray(ds?.pairs) ? ds.pairs : [];
      const top = pairs.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0];
      if (top?.chainId) {
        const matched = resolveChain(top.chainId);
        if (matched) return matched;
      }
    } catch {}
    throw new Error(`Could not auto-detect which EVM chain "${address}" belongs to. Pass --chain bnb|base|eth|arb|robinhood|polygon|avax|op`);
  }
  throw new Error(`Unrecognized token address format: "${address}".`);
}

export async function gather(address, { chain: chainHint, rpcUrl } = {}) {
  const chain = await detectChain(address, chainHint);

  if (chain.type === "solana") {
    const [rcRes, dsRes] = await Promise.allSettled([
      getJson(`https://api.rugcheck.xyz/v1/tokens/${address}/report`, { retries: 2 }),
      getJson(`https://api.dexscreener.com/tokens/v1/solana/${address}`, { retries: 2 }),
    ]);
    const report = rcRes.status === "fulfilled" ? rcRes.value : null;
    const list = dsRes.status === "fulfilled" && Array.isArray(dsRes.value) ? dsRes.value : [];
    const pair = list.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0] || null;
    return {
      chain: chain.key, chainName: chain.name, chainType: chain.type, address,
      report, pair,
      unavailable: [rcRes.status !== "fulfilled" && "RugCheck", dsRes.status !== "fulfilled" && "DexScreener"].filter(Boolean),
    };
  }

  if (chain.type === "sui") {
    const [gpRes, dsRes] = await Promise.allSettled([
      getJson(`https://api.gopluslabs.io/api/v1/sui/token_security?contract_addresses=${encodeURIComponent(address)}`, { retries: 2 }),
      getJson(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(address)}`, { retries: 2 }),
    ]);
    const suiSec = gpRes.status === "fulfilled" && gpRes.value?.result ? Object.values(gpRes.value.result)[0] || null : null;
    const pairs = dsRes.status === "fulfilled" && Array.isArray(dsRes.value?.pairs) ? dsRes.value.pairs : [];
    const pair = pairs.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0] || null;
    return {
      chain: chain.key, chainName: chain.name, chainType: chain.type, address,
      suiSec, pair,
      unavailable: [gpRes.status !== "fulfilled" && "GoPlus Sui", dsRes.status !== "fulfilled" && "DexScreener"].filter(Boolean),
    };
  }

  if (chain.type === "ton") {
    const [tonRes, dsRes] = await Promise.allSettled([
      getJson(`https://tonapi.io/v2/jettons/${encodeURIComponent(address)}`, { retries: 2 }),
      getJson(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(address)}`, { retries: 2 }),
    ]);
    const jetton = tonRes.status === "fulfilled" ? tonRes.value : null;
    const pairs = dsRes.status === "fulfilled" && Array.isArray(dsRes.value?.pairs) ? dsRes.value.pairs : [];
    const pair = pairs.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0] || null;
    return {
      chain: chain.key, chainName: chain.name, chainType: chain.type, address,
      jetton, pair,
      unavailable: [tonRes.status !== "fulfilled" && "TonAPI", dsRes.status !== "fulfilled" && "DexScreener"].filter(Boolean),
    };
  }

  // EVM & Robinhood Chain
  const lower = address.toLowerCase();
  const resolvedRpc = rpcUrl || chain.rpc;
  const [gpRes, hpRes, dsRes, rpcRes, expRes] = await Promise.allSettled([
    chain.goplus ? getJson(`https://api.gopluslabs.io/api/v1/token_security/${chain.id}?contract_addresses=${lower}`, { retries: 2 }) : Promise.resolve(null),
    chain.honeypot ? getJson(`https://api.honeypot.is/v2/IsHoneypot?address=${lower}&chainID=${chain.id}`, { retries: 2 }) : Promise.resolve(null),
    getJson(`https://api.dexscreener.com/latest/dex/tokens/${lower}`, { retries: 2 }),
    inspectEvmOnChain(resolvedRpc, lower),
    chain.explorerApi ? getJson(`${chain.explorerApi}/tokens/${lower}`, { retries: 1, timeout: 7000 }) : Promise.resolve(null),
  ]);

  const goplus = gpRes.status === "fulfilled" && gpRes.value?.result ? Object.values(gpRes.value.result)[0] || null : null;
  const honeypot = hpRes.status === "fulfilled" ? hpRes.value : null;
  const allPairs = dsRes.status === "fulfilled" && Array.isArray(dsRes.value?.pairs) ? dsRes.value.pairs : [];
  const chainPairs = allPairs.filter((p) => (p.chainId || "").toLowerCase() === chain.dexChainId);
  const pair = chainPairs.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0] || null;
  const onChain = rpcRes.status === "fulfilled" ? rpcRes.value : null;
  const explorerToken = expRes.status === "fulfilled" ? expRes.value : null;

  return {
    chain: chain.key, chainId: chain.id, chainName: chain.name, chainType: chain.type, address: lower,
    goplus, honeypot, pair, onChain, explorerToken,
    unavailable: [
      chain.goplus && gpRes.status !== "fulfilled" && "GoPlus",
      chain.honeypot && hpRes.status !== "fulfilled" && "Honeypot.is",
      dsRes.status !== "fulfilled" && "DexScreener",
      rpcRes.status !== "fulfilled" && `${chain.name} RPC`,
    ].filter(Boolean),
  };
}

/** Pure multi-chain 0-100 risk assessment across EVM, Robinhood Chain, Solana, Sui, and TON. */
export function assess(data) {
  const { chainType, pair, now = Date.now() } = data;
  const findings = [];
  const add = (level, points, title, detail) => findings.push({ level, points, title, detail });
  let buyPct = null;
  let sellPct = null;

  if (chainType === "solana") {
    const r = data.report;
    if (r?.rugged) add("danger", 100, "Marked as rugged", "RugCheck flags this token as rugged.");
    if (r?.token?.mintAuthority) add("danger", 35, "Mint authority active", "Deployer can mint unlimited tokens.");
    else if (r?.token) add("ok", 0, "Mint authority revoked", "Supply cannot be inflated.");
    if (r?.token?.freezeAuthority) add("danger", 35, "Freeze authority active", "Accounts can be frozen from selling.");
    else if (r?.token) add("ok", 0, "Freeze authority revoked", "Wallets cannot be frozen.");
    if (Number(r?.graphInsidersDetected) > 0) add("warn", 10, `Insider network (${r.graphInsidersDetected} wallets)`, "RugCheck detected linked launch wallets.");
  } else if (chainType === "sui") {
    const s = data.suiSec;
    if (s) {
      if (s.mintable?.value === "1") add("danger", 30, "TreasuryCap / Mintable active", "Supply can still be minted.");
      else add("ok", 0, "Not mintable", "Mint capability is not active.");
      if (s.blacklist?.value === "1") add("warn", 15, "Blacklist capability present", "DenyList / blacklist can block wallets.");
      if (s.contract_upgradeable?.value === "1") add("warn", 20, "Upgradeable Sui package", "Package UpgradeCap is still active.");
      else add("ok", 0, "Immutable package", "Contract is not flagged as upgradeable.");
      if (s.metadata_modifiable?.value === "1") add("warn", 5, "Metadata modifiable", "Name/symbol/icon can be edited.");
    }
  } else if (chainType === "ton") {
    const j = data.jetton;
    if (j) {
      if (j.mintable) add("danger", 30, "Jetton is mintable", "Admin wallet can mint additional jettons.");
      else add("ok", 0, "Not mintable", "Jetton supply is fixed.");
      if (j.admin?.address) add("warn", 15, "Active Jetton admin", `Admin ${j.admin.address.slice(0, 14)}… controls contract metadata/minting.`);
      else add("ok", 0, "Admin renounced", "No active Jetton admin address.");
      if (j.verification === "blacklist") add("danger", 100, "Flagged as scam on TonAPI", "Jetton is on the TonAPI blacklist.");
      else if (j.verification === "whitelist") add("ok", 0, "Verified Jetton", "Whitelisted on TonAPI.");
    }
  } else {
    // EVM & Robinhood Chain
    const { goplus, honeypot, onChain } = data;
    if (honeypot?.honeypotResult?.isHoneypot === true || goplus?.is_honeypot === "1") {
      add("danger", 100, "Honeypot detected", honeypot?.honeypotResult?.honeypotReason || "Contract blocks selling.");
    } else if (honeypot?.simulationSuccess || goplus) {
      add("ok", 0, "Not flagged as a honeypot", "Static and/or simulated sell checks passed.");
    }

    buyPct = honeypot?.simulationResult?.buyTax != null ? Number(honeypot.simulationResult.buyTax)
      : (goplus?.buy_tax != null && goplus.buy_tax !== "" ? Number(goplus.buy_tax) * 100 : null);
    sellPct = honeypot?.simulationResult?.sellTax != null ? Number(honeypot.simulationResult.sellTax)
      : (goplus?.sell_tax != null && goplus.sell_tax !== "" ? Number(goplus.sell_tax) * 100 : null);

    if (sellPct !== null && Number.isFinite(sellPct)) {
      if (sellPct >= 25) add("danger", 45, `Extreme sell tax (${sellPct.toFixed(1)}%)`, "Heavy exit tax.");
      else if (sellPct >= 10) add("danger", 25, `High sell tax (${sellPct.toFixed(1)}%)`, "Elevated sell tax.");
      else if (sellPct > 3) add("warn", 10, `Moderate sell tax (${sellPct.toFixed(1)}%)`, "Non-trivial exit fee.");
      else add("ok", 0, `Low sell tax (${sellPct.toFixed(1)}%)`, "Normal exit fee.");
    }

    if (goplus?.is_open_source === "0") add("danger", 30, "Unverified contract", "Source code is not verified.");
    else if (goplus?.is_open_source === "1") add("ok", 0, "Verified source code", "Contract is open source.");

    if (goplus?.is_proxy === "1" || onChain?.proxyImplementation || onChain?.bytecode?.isMinimalProxy) {
      add("danger", 25, "Upgradeable proxy contract", "Logic can be swapped by proxy admin.");
    }
    if (goplus?.is_mintable === "1" || (!goplus && onChain?.bytecode?.selectors?.some((s) => s.key === "mint" || s.key === "mintSimple"))) {
      add("danger", 25, "Mint capability detected", "Supply may be inflatable.");
    }
    if (goplus?.owner_change_balance === "1") add("danger", 40, "Owner can alter balances", "Admin can drain holder balances.");
    if (goplus?.can_take_back_ownership === "1") add("danger", 30, "Can reclaim ownership", "Backdoor to restore owner privileges.");
    if (goplus?.hidden_owner === "1") add("danger", 25, "Hidden owner", "Privileged controller outside owner().");
    if (goplus?.selfdestruct === "1" || onChain?.bytecode?.hasSelfDestruct) add("danger", 35, "SELFDESTRUCT present", "Contract may be self-destructible.");
    if (goplus?.is_blacklisted === "1") add("warn", 15, "Blacklist present", "Owner can block wallets.");
    if (goplus?.transfer_pausable === "1" || onChain?.paused) add(onChain?.paused ? "danger" : "warn", onChain?.paused ? 35 : 15, onChain?.paused ? "Transfers paused" : "Pausable transfers", "Trading can be frozen.");
    if (goplus?.slippage_modifiable === "1") add("danger", 25, "Modifiable taxes", "Owner can change tax rates post-launch.");

    const ownerAddr = (goplus?.owner_address || onChain?.owner || "").toLowerCase();
    if (ownerAddr) {
      if (DEAD_ADDRS.has(ownerAddr)) add("ok", 0, "Ownership renounced", "Owner is zero/burn address.");
      else add("warn", 8, "Active contract owner", `Owner ${ownerAddr.slice(0, 10)}…${ownerAddr.slice(-4)} active.`);
    }
  }

  // Universal DEX liquidity & zero-sell honeypot check
  if (pair) {
    const liq = Number(pair.liquidity?.usd) || 0;
    if (liq < 5000) add("danger", 20, `Liquidity is only $${Math.round(liq).toLocaleString()}`, "Severe slippage and exit risk.");
    else if (liq < 25000) add("warn", 10, `Liquidity is $${Math.round(liq).toLocaleString()}`, "Thin liquidity.");
    else add("ok", 0, `Liquidity is $${Math.round(liq).toLocaleString()}`, `Deepest pool on ${pair.dexId}.`);
    const buys = Number(pair.txns?.h24?.buys) || 0;
    const sells = Number(pair.txns?.h24?.sells) || 0;
    if (buys >= 40 && sells === 0) add("danger", 40, "Nobody has sold in 24h", `${buys} buys and 0 sells — honeypot pattern.`);
  } else {
    add("warn", 10, "No active DEX pool indexed", "DexScreener lists no liquid pool for this token.");
  }

  const score = Math.min(100, findings.reduce((s, f) => s + f.points, 0));
  const verdict = score >= 60 ? "HIGH RISK" : score >= 25 ? "CAUTION" : "LOW RISK";
  const order = { danger: 0, warn: 1, ok: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level] || b.points - a.points);
  return {
    score,
    verdict,
    taxes: {
      buyPct: buyPct !== null && Number.isFinite(buyPct) ? Number(buyPct.toFixed(2)) : null,
      sellPct: sellPct !== null && Number.isFinite(sellPct) ? Number(sellPct.toFixed(2)) : null,
    },
    findings,
  };
}
