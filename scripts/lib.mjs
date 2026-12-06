// Shared Node helpers for the admin and keeper scripts.
import { readFileSync } from "node:fs";
import { AnchorProvider, Program, Wallet } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";

export const idl = JSON.parse(readFileSync(new URL("../src/idl.json", import.meta.url)));
export const PROGRAM_ID = new PublicKey(idl.address);
export const RPC = process.env.RPC_URL || "https://api.devnet.solana.com";
export const MARKETS = [
  { symbol: "SOL", feedId: "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d", priceAccount: new PublicKey("7UVimffxr9ow1uXYxsr4LHAcV58mLzhmwaeKvJ1pjLiE"), volBps: 11000, floorBps: 8000 },
  { symbol: "BTC", feedId: "e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43", priceAccount: new PublicKey("4cSM2e6rvbGQUFiJbqytoVMi5GgghSMr8LwVrT9VPSPo"), volBps: 6000, floorBps: 4000 },
  { symbol: "ETH", feedId: "ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", priceAccount: new PublicKey("42amVS4KgzR9rA28tkVYqVXjq9Qa8dcZQMbH5EYFX6XC"), volBps: 8000, floorBps: 5500 },
];
export const pda = (...seeds) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];
export const CONFIG = pda(Buffer.from("config"));
export const USDC_MINT = pda(Buffer.from("usdc"));
export const SHARE_MINT = pda(Buffer.from("shares"));
export const VAULT = pda(Buffer.from("vault"));
export const marketPda = (feedId) => pda(Buffer.from("market"), Buffer.from(feedId, "hex"));

export function loadKeypair(envName, fallbackPath) {
  const raw = process.env[envName] ?? (fallbackPath ? readFileSync(fallbackPath, "utf8") : null);
  if (!raw) throw new Error(`Set ${envName} (JSON secret key array).`);
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
}

export function connect(keypair) {
  const connection = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(connection, new Wallet(keypair), { commitment: "confirmed" });
  return { connection, provider, program: new Program(idl, provider) };
}

export const symbolBytes = (s) => [...Buffer.from(s.padEnd(12, "\0"))];
export const log = (...a) => console.log(new Date().toISOString(), ...a);
