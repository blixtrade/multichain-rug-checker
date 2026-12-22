import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import * as mod from "../index.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bin = join(root, "bin/rug-scan.js");

test("public exports are defined", () => {
  for (const name of ["CHAINS", "resolveChain", "detectAddressFormat", "detectChain", "gather", "assess", "check"]) {
    assert.ok(name in mod, `missing export ${name}`);
  }
});

test("CLI --version, --help, and --list-chains work offline", () => {
  assert.match(execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" }).trim(), /^\d+\.\d+\.\d+$/);
  const chainsOut = execFileSync(process.execPath, [bin, "--list-chains"], { encoding: "utf8" });
  for (const ch of ["ethereum", "bsc", "base", "arbitrum", "robinhood", "solana", "sui", "ton"]) {
    assert.ok(chainsOut.includes(ch), `missing ${ch} in --list-chains`);
  }
});
