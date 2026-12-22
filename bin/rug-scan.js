#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { age, c, footer, main, parseArgs, price, toCsv, usd } from "../lib/core.js";
import { CHAINS } from "../lib/chains.js";
import { assess, gather } from "../lib/assess.js";

const HELP = `multichain-rug-checker: universal all-chains rug pull & honeypot scanner

Usage:
  rug-scan <address> [<address> ...] [--chain <name>] [options]

Options:
  --chain <name>  Chain name/alias/ID (auto-detected if omitted)
  --list-chains   List all supported chains and aliases
  --rpc <url>     Custom RPC URL override (EVM / Robinhood)
  --json          Structured JSON output
  --csv           RFC 4180 CSV summary table
  --fail-on <n>   Exit code 2 if any token scores >= n (default 60)
  --version, -v   Show package version
  --help, -h      Show this help

Examples:
  rug-scan 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --chain bnb
  rug-scan 0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02 --chain rh-testnet
  rug-scan 0x2::sui::SUI
  rug-scan EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs
`;

const ICON = { danger: c.red("✖"), warn: c.yellow("▲"), ok: c.green("✔") };

main(async () => {
  const args = parseArgs(process.argv.slice(2), { booleans: ["list-chains", "json", "csv", "help", "version"] });
  if (args.version) {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    console.log(pkg.version);
    return;
  }
  if (args["list-chains"]) {
    for (const ch of Object.values(CHAINS)) {
      console.log(`${ch.key.padEnd(20)} ${String(ch.id ?? ch.type).padEnd(8)} ${ch.name}  (${ch.aliases.join(", ") || "-"})`);
    }
    return;
  }
  if (args.help || !args._.length) {
    console.log(HELP);
    process.exit(args.help ? 0 : 1);
  }
  const failOn = args["fail-on"] !== undefined ? Number(args["fail-on"]) : 60;
  if (!Number.isFinite(failOn) || failOn < 0 || failOn > 100) {
    throw new Error(`Invalid --fail-on value "${args["fail-on"]}". Expected 0-100.`);
  }

  const results = [];
  for (const addr of args._) {
    const data = await gather(addr, { chain: args.chain, rpcUrl: args.rpc });
    const result = assess(data);
    const name = data.goplus?.token_name || data.honeypot?.token?.name || data.report?.tokenMeta?.name
      || data.jetton?.metadata?.name || data.explorerToken?.name || data.onChain?.name || data.pair?.baseToken?.name || "Unknown token";
    const symbol = data.goplus?.token_symbol || data.honeypot?.token?.symbol || data.report?.tokenMeta?.symbol
      || data.jetton?.metadata?.symbol || data.explorerToken?.symbol || data.onChain?.symbol || data.pair?.baseToken?.symbol || "?";

    results.push({
      chain: data.chain,
      chainName: data.chainName,
      address: data.address,
      name,
      symbol,
      ...result,
      unavailable: data.unavailable,
      market: data.pair ? {
        dex: data.pair.dexId,
        priceUsd: Number(data.pair.priceUsd),
        liquidityUsd: data.pair.liquidity?.usd ?? null,
        marketCap: data.pair.marketCap ?? data.pair.fdv ?? null,
        url: data.pair.url,
      } : null,
    });
    if (args.json || args.csv) continue;

    const colour = result.score >= 60 ? c.red : result.score >= 25 ? c.yellow : c.green;
    console.log(`\n${c.bold(`${name} (${symbol})`)}  ${c.dim(data.address)}  ${c.cyan(`[${data.chainName}]`)}`);
    if (data.pair) {
      console.log(c.dim(`${price(data.pair.priceUsd)}  ·  mcap ${usd(data.pair.marketCap ?? data.pair.fdv)}  ·  liquidity ${usd(data.pair.liquidity?.usd)}  ·  age ${data.pair.pairCreatedAt ? age(Date.now() - data.pair.pairCreatedAt) : "-"}`));
    }
    console.log(`\nRisk score ${colour(c.bold(`${result.score}/100`))}  ${colour(result.verdict)}\n`);
    for (const f of result.findings) {
      console.log(`  ${ICON[f.level]} ${f.level === "ok" ? f.title : c.bold(f.title)}\n    ${c.dim(f.detail)}`);
    }
    if (data.unavailable.length) console.log(c.yellow(`\n  Not checked: ${data.unavailable.join(", ")} unavailable.`));
  }

  if (args.json) console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
  else if (args.csv) console.log(toCsv(results));
  else footer("/rug-pull-scanner", "Full multi-chain safety terminal");

  if (results.some((r) => r.score >= failOn)) process.exitCode = 2;
});
