# Tripwire

**Your liquidation, insured.** Tripwire is liquidation cover for perp traders on Solana. You set a tripwire at your liquidation price, pay a small premium, and if the market touches that price before your cover ends, USDC lands in your wallet automatically. The touch is proven by the Pyth price on Solana. There is no claims process and no one decides.

- **Live app:** https://tripwire-cover.vercel.app *(devnet, test USDC)*
- **Program (devnet):** [`3E3UAuyVNJup2DLnCn75tkmncp3vkFWWN7KQEauGnutx`](https://explorer.solana.com/address/3E3UAuyVNJup2DLnCn75tkmncp3vkFWWN7KQEauGnutx?cluster=devnet)
- Built for the Solana *Perps and Prediction Markets* hackathon, December 2026. Everything in this repository was built during the hackathon.

## The problem

A leveraged trader's worst moment is a wick through their liquidation price. The margin is gone, often in seconds, and today there is nothing to buy that pays out when it happens. Stop-losses fill late in the same thin books, and adding margin ties up capital that is idle most of the time.

## The product

A cover is a **binary touch market**: *"SOL touches $55.00 before Friday 15:00"*. The trader buys YES. Underwriters, pooled in a vault, hold the other side.

1. **Set the tripwire.** Pick SOL, BTC or ETH, long or short, and a trigger price. You can also import an open Pacifica position in one click; its liquidation price becomes the trigger and its margin the payout.
2. **Pay a priced premium.** The program prices the touch probability on chain from the live Pyth price and the market's volatility. It charges the oracle's confidence interval to the buyer and refuses near-certain touches. The app shows the same quote before you sign, and a parity test keeps the browser and program identical.
3. **Get paid on a touch.** When a Pyth price account on Solana shows the price at or through the trigger inside the cover window, **anyone** can call `trigger`, and the payout goes to the cover owner's token account. A keeper does this automatically, and the owner can do it themselves from the app.

Underwriters deposit USDC into the vault and earn every premium. Every open payout is fully collateralised, and the program refuses new cover beyond 80% utilisation. Capital backing open covers cannot be withdrawn until those covers settle.

## Why this belongs on Solana

- **Settlement is proven, not decided.** `trigger` accepts any `PriceUpdateV2` account that is owned by the Pyth receiver program, **fully** Wormhole-verified, for the market's feed, and published inside the cover window. The payout depends only on signed oracle data that the program verifies.
- **Pyth's sponsored price accounts live on Solana** and update continuously, so touches can be detected and settled in the same place the price is published, within seconds and for a fraction of a cent.
- **Perp traders are already here:** Pacifica and Phoenix are Solana venues, and Tripwire reads Pacifica positions directly.

## How a cover settles

```
 buy_cover ──► Cover account (owner, barrier, window, payout)   premium ─► Vault
                    │                                          payout locked
 Pyth price account (owned by Pyth receiver, Full verification, feed = market)
                    │  price ≤ barrier (long) / ≥ barrier (short)
                    │  start ≤ publish_time ≤ expiry
 trigger (anyone) ──┴──► Vault ─► owner's USDC account           status = Paid
 expire  (anyone, after expiry + 10 min grace) ──► payout unlocked status = Expired
```

## Program

`programs/tripwire/src/lib.rs` (Anchor 0.32):

| Instruction | Who | What |
|---|---|---|
| `initialize`, `update_config` | admin | Vault, test-USDC mint, share mint; utilisation cap, spread, minimum premium |
| `add_market`, `update_market` | admin | Feed ID, volatility, duration bounds, max payout |
| `deposit`, `withdraw` | underwriter | Shares priced at vault value; withdrawals limited to unlocked USDC |
| `buy_cover` | trader | Prices on chain, takes the premium, locks the payout, creates the cover |
| `trigger` | anyone | Verifies the Pyth touch and pays the owner |
| `expire` | anyone | Releases the payout lock of an untouched cover after the grace period |
| `faucet`, `admin_mint` | devnet only | Test USDC; both are disabled when the faucet flag is off |

**Pricing:** `p = 2·N(−ln(S/B) / (σ√T))`, the touch probability of a driftless lognormal price (reflection principle). `S` is taken from the edge of Pyth's confidence band nearest the barrier. The rate is `max(p·(1 + spread), minimum)`, and cover is refused above 90%.

**Volatility:** each market's σ is an operator parameter. The keeper keeps it at or above 1.1× realised 24-hour volatility (from Pacifica 15-minute candles) and never below a floor, so cover is not sold below observed risk.

## Honest limits

- A touch is a Pyth update at or beyond the trigger. A wick that happens entirely between two updates is not a touch.
- Pricing is a model with an operator-set volatility, not a market-discovered price. This version sells cover from a vault; it is not a peer-to-peer order book.
- Tripwire pays on the oracle touch whether or not your venue liquidated you; it is cover, not a stop.
- Devnet with test USDC. Unaudited.

## Tests

- **Rust unit tests** (`cargo test -p tripwire`): normal CDF, touch probability, premium rules, the Pyth layout parser, and JS/Rust pricing parity.
- **Integration tests** (`tests-rs`, LiteSVM running the compiled program):
  - full lifecycle: underwrite, buy, no-touch, out-of-window touch, payout redirection attempt, touch and payout, double trigger, expiry and grace, locked-capital withdrawal, final accounting;
  - every rejection path: stale, wrong-feed, partially verified and foreign-owned oracle accounts, wrong-side and near-certain barriers, duration bounds, slippage, capacity, payout cap;
  - admin-only and devnet-only mint.
- **JS tests** (`npm test`): browser pricing equals the program's premiums; Pyth parsing.

## Run it

```bash
npm install
npm run dev                       # app on http://127.0.0.1:5180
node scripts/keeper.mjs           # KEEPER_KEYPAIR='[..]' optional ADMIN_KEYPAIR for volatility updates
```

Build and test the program with the official Anchor image:

```bash
docker run --rm -v "$PWD:/work" -w /work solanafoundation/anchor:v0.32.1 anchor build      # IDL + test binary
docker run --rm -v "$PWD:/work" -w /work/tests-rs solanafoundation/anchor:v0.32.1 cargo test
```

Devnet (Agave 4.x) only accepts **SBPF v3** programs. Build the deployable binary with the Agave 4 toolchain (`cargo-build-sbf --arch v3`, platform-tools v1.53) and deploy it with the Agave 4 CLI. Older CLIs reject the v3 file locally, and the cluster rejects v0 to v2 with "Detected sbpf_version required by the executable which are not enabled".

## Credits

Prices: [Pyth Network](https://pyth.network) sponsored price accounts on Solana. Positions and candles: the [Pacifica](https://pacifica.fi) public API. Wallets: Solana wallet adapter with Solflare.
