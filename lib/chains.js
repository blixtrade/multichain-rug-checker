// Registry of all supported chains (EVM + Robinhood + Solana + Sui + TON) with multi-RPC failover.
export const CHAINS = {
  ethereum: {
    key: "ethereum", aliases: ["eth", "1"], type: "evm", id: 1, name: "Ethereum", dexChainId: "ethereum",
    rpc: "https://ethereum-rpc.publicnode.com",
    rpcs: ["https://ethereum-rpc.publicnode.com", "https://eth.drpc.org", "https://1rpc.io/eth"],
    goplus: true, honeypot: true,
  },
  bsc: {
    key: "bsc", aliases: ["bnb", "56"], type: "evm", id: 56, name: "BNB Smart Chain", dexChainId: "bsc",
    rpc: "https://bsc-dataseed.binance.org",
    rpcs: ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com", "https://bsc.drpc.org"],
    goplus: true, honeypot: true,
  },
  base: {
    key: "base", aliases: ["8453"], type: "evm", id: 8453, name: "Base", dexChainId: "base",
    rpc: "https://mainnet.base.org",
    rpcs: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://base.drpc.org"],
    goplus: true, honeypot: true,
  },
  arbitrum: {
    key: "arbitrum", aliases: ["arb", "42161"], type: "evm", id: 42161, name: "Arbitrum", dexChainId: "arbitrum",
    rpc: "https://arb1.arbitrum.io/rpc",
    rpcs: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  optimism: {
    key: "optimism", aliases: ["op", "10"], type: "evm", id: 10, name: "Optimism", dexChainId: "optimism",
    rpc: "https://mainnet.optimism.io",
    rpcs: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  polygon: {
    key: "polygon", aliases: ["matic", "pol", "137"], type: "evm", id: 137, name: "Polygon", dexChainId: "polygon",
    rpc: "https://polygon-bor-rpc.publicnode.com",
    rpcs: ["https://polygon-bor-rpc.publicnode.com", "https://polygon.drpc.org"],
    goplus: true, honeypot: false,
  },
  avalanche: {
    key: "avalanche", aliases: ["avax", "43114"], type: "evm", id: 43114, name: "Avalanche", dexChainId: "avalanche",
    rpc: "https://api.avax.network/ext/bc/C/rpc",
    rpcs: ["https://api.avax.network/ext/bc/C/rpc", "https://avalanche-c-chain-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  linea: {
    key: "linea", aliases: ["59144"], type: "evm", id: 59144, name: "Linea", dexChainId: "linea",
    rpc: "https://rpc.linea.build",
    rpcs: ["https://rpc.linea.build", "https://linea-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  blast: {
    key: "blast", aliases: ["81457"], type: "evm", id: 81457, name: "Blast", dexChainId: "blast",
    rpc: "https://rpc.blast.io",
    rpcs: ["https://rpc.blast.io", "https://blast-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  sonic: {
    key: "sonic", aliases: ["146"], type: "evm", id: 146, name: "Sonic", dexChainId: "sonic",
    rpc: "https://rpc.soniclabs.com",
    rpcs: ["https://rpc.soniclabs.com", "https://sonic-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  berachain: {
    key: "berachain", aliases: ["bera", "80094"], type: "evm", id: 80094, name: "Berachain", dexChainId: "berachain",
    rpc: "https://rpc.berachain.com",
    rpcs: ["https://rpc.berachain.com", "https://berachain-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  abstract: {
    key: "abstract", aliases: ["abs", "2741"], type: "evm", id: 2741, name: "Abstract", dexChainId: "abstract",
    rpc: "https://api.mainnet.abs.xyz",
    rpcs: ["https://api.mainnet.abs.xyz", "https://abstract.drpc.org"],
    goplus: true, honeypot: false,
  },
  unichain: {
    key: "unichain", aliases: ["uni", "130"], type: "evm", id: 130, name: "Unichain", dexChainId: "unichain",
    rpc: "https://mainnet.unichain.org",
    rpcs: ["https://mainnet.unichain.org", "https://unichain-rpc.publicnode.com"],
    goplus: true, honeypot: false,
  },
  monad: {
    key: "monad", aliases: ["mon", "143"], type: "evm", id: 143, name: "Monad", dexChainId: "monad",
    rpc: "https://rpc.monad.xyz",
    rpcs: ["https://rpc.monad.xyz", "https://monad-mainnet.drpc.org"],
    goplus: true, honeypot: false,
  },
  hyperevm: {
    key: "hyperevm", aliases: ["hype", "hyper", "999"], type: "evm", id: 999, name: "HyperEVM", dexChainId: "hyperevm",
    rpc: "https://rpc.hyperliquid.xyz/evm",
    rpcs: ["https://rpc.hyperliquid.xyz/evm", "https://hyperliquid.drpc.org"],
    goplus: true, honeypot: false,
  },
  robinhood: {
    key: "robinhood", aliases: ["rh", "4663"], type: "robinhood", id: 4663, name: "Robinhood Chain", dexChainId: "robinhood",
    rpc: "https://rpc.mainnet.chain.robinhood.com",
    rpcs: ["https://rpc.mainnet.chain.robinhood.com"],
    explorerApi: "https://robinhoodchain.blockscout.com/api/v2",
  },
  "robinhood-testnet": {
    key: "robinhood-testnet", aliases: ["rh-testnet", "46630"], type: "robinhood", id: 46630, name: "Robinhood Chain Testnet", dexChainId: "robinhood",
    rpc: "https://rpc.testnet.chain.robinhood.com",
    rpcs: ["https://rpc.testnet.chain.robinhood.com"],
    explorerApi: "https://explorer.testnet.chain.robinhood.com/api/v2",
  },
  solana: { key: "solana", aliases: ["sol"], type: "solana", id: null, name: "Solana", dexChainId: "solana", rpc: "https://api.mainnet-beta.solana.com" },
  sui: { key: "sui", aliases: [], type: "sui", id: null, name: "Sui", dexChainId: "sui" },
  ton: { key: "ton", aliases: [], type: "ton", id: null, name: "TON", dexChainId: "ton" },
};

export function resolveChain(input) {
  if (!input) return null;
  const k = String(input).trim().toLowerCase();
  if (CHAINS[k]) return CHAINS[k];
  for (const ch of Object.values(CHAINS)) {
    if (ch.aliases.includes(k)) return ch;
  }
  return null;
}

export function detectAddressFormat(address) {
  const s = String(address || "").trim();
  if (/^0x[0-9a-fA-F]+::[A-Za-z_][A-Za-z0-9_]*::[A-Za-z_][A-Za-z0-9_]*$/.test(s)) return "sui";
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) return "evm";
  if (/^(EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}$/.test(s) || /^-?[0-9]+:[0-9a-fA-F]{64}$/.test(s)) return "ton";
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return "solana";
  return null;
}
