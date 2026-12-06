// Sends a little devnet SOL for transaction fees to wallets that have none, so
// testers can try Tripwire without visiting a faucet. Devnet only.
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";

const AMOUNT = 0.03 * LAMPORTS_PER_SOL;
const MIN_BALANCE = 0.01 * LAMPORTS_PER_SOL;
const seen = new Map();

export async function airdrop(address, ip = "") {
  let to;
  try {
    to = new PublicKey(address);
  } catch {
    return { status: 400, body: { error: "Invalid address." } };
  }
  const key = globalThis.process.env.SPONSOR_KEYPAIR;
  if (!key) return { status: 503, body: { error: "Fee sponsor is not configured." } };
  const now = Date.now();
  for (const k of [to.toBase58(), ip]) {
    if (k && now - (seen.get(k) ?? 0) < 10 * 60_000) return { status: 429, body: { error: "Already topped up recently. Try again in a few minutes." } };
  }
  const connection = new Connection(globalThis.process.env.RPC_URL || "https://api.devnet.solana.com", "confirmed");
  const balance = await connection.getBalance(to);
  if (balance >= MIN_BALANCE) return { status: 200, body: { ok: true, skipped: true, balance } };
  const sponsor = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(key)));
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: sponsor.publicKey, toPubkey: to, lamports: AMOUNT }));
  const signature = await connection.sendTransaction(tx, [sponsor]);
  await connection.confirmTransaction(signature, "confirmed");
  seen.set(to.toBase58(), now);
  if (ip) seen.set(ip, now);
  return { status: 200, body: { ok: true, signature, lamports: AMOUNT } };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
    const r = await airdrop(body?.address, ip);
    res.status(r.status).json(r.body);
  } catch (e) {
    res.status(500).json({ error: "Top-up failed. Try again shortly." });
  }
}
