import React, { useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Code2 } from "lucide-react";
import { useTripwire } from "./useTripwire.js";
import { CoverBuilder } from "./components/CoverBuilder.jsx";
import { Activity, MyCovers, Vault } from "./components/Panels.jsx";
import { CLUSTER, MARKETS, PROGRAM_ID, explorer } from "./config.js";
import { price as fmtPrice, usdc } from "./format.js";

const TABS = [
  { id: "mine", label: "My covers" },
  { id: "vault", label: "Underwrite" },
  { id: "market", label: "Live market" },
];

export default function App() {
  const state = useTripwire();
  const [tab, setTab] = useState("mine");
  const { protocol, prices, account } = state;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1240px] flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-4">
        <a href="/" className="flex items-center gap-2.5" aria-label="Tripwire home">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span className="text-[17px] font-semibold tracking-tight">Tripwire</span>
          <span className="rounded-md border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[11px] font-medium text-amber">{CLUSTER}</span>
        </a>
        <div className="flex items-center gap-2">
          {account && (
            <span className="hidden font-mono text-[13px] text-muted tabular sm:inline" data-testid="wallet-usdc">
              {usdc(account.usdc)}
            </span>
          )}
          <WalletMultiButton />
        </div>
      </header>

      <div className="hidden gap-5 border-y border-line py-2 text-[13px] sm:flex" aria-label="Live Pyth prices">
        {MARKETS.map((m) => (
          <span key={m.symbol} className="flex gap-1.5">
            <span className="text-faint">{m.symbol}</span>
            <span className="font-mono tabular">{prices[m.symbol] ? fmtPrice(prices[m.symbol].usd) : "—"}</span>
          </span>
        ))}
        <span className="ml-auto text-faint">Prices: Pyth oracle accounts on Solana</span>
      </div>

      {state.payouts.map((c) => (
        <div key={c.address.toBase58()} role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-safe/40 bg-panel p-4 shadow-2xl sm:inset-x-auto sm:right-6" data-testid="payout-toast">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-safe text-safe-ink font-bold">$</span>
          <span className="flex-1 text-[14px]">
            <strong className="block text-safe">Tripwire hit: {usdc(c.payout)} paid</strong>
            <span className="text-muted">The price touched your trigger. The payout is already in your wallet.</span>
          </span>
          <button className="btn-ghost h-8" onClick={() => state.dismissPayout(c.address)}>Close</button>
        </div>
      ))}
      <main className="flex-1">
        <section className="py-8 sm:py-12">
          <h1 className="max-w-3xl text-[34px] font-semibold leading-[1.08] sm:text-[52px]">
            Your liquidation, <span className="text-wire">insured.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted sm:text-[18px]">
            Set a tripwire at your perp liquidation price. If the market touches it before your cover ends, Tripwire pays you
            automatically, proven by the Pyth price on Solana. No claims process, no one decides.
          </p>
          {protocol?.deployed && (
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-faint">
              <span><span className="font-mono text-fg">{protocol.config.coverCount}</span> covers written</span>
              <span><span className="font-mono text-fg">{usdc(protocol.config.totalPayouts)}</span> paid to traders</span>
              <span><span className="font-mono text-fg">{usdc(protocol.vaultAmount)}</span> in the underwriter vault</span>
            </p>
          )}
        </section>

        <CoverBuilder state={state} onBought={() => setTab("mine")} />

        <section className="mt-10" aria-label="Covers and vault">
          <div role="tablist" aria-label="Views" className="mb-4 flex gap-1 border-b border-line">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                id={`tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-[14px] font-medium transition-colors ${tab === t.id ? "border-wire text-fg" : "border-transparent text-muted hover:text-fg"}`}
              >
                {t.label}
                {t.id === "mine" && state.myCovers.length > 0 && <span className="ml-1.5 text-faint">{state.myCovers.length}</span>}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === "mine" && <MyCovers state={state} />}
            {tab === "vault" && <Vault state={state} />}
            {tab === "market" && <Activity state={state} />}
          </div>
        </section>

        <HowItWorks />
      </main>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-[12px] text-faint">
        <span>
          Tripwire runs on Solana {CLUSTER} with test USDC. Unaudited hackathon software: not financial advice, no real funds.
        </span>
        <span className="flex gap-4">
          <a className="hover:text-fg" href={explorer("address", PROGRAM_ID.toBase58())} target="_blank" rel="noreferrer">
            Program {PROGRAM_ID.toBase58().slice(0, 4)}…
          </a>
          <a className="inline-flex items-center gap-1 hover:text-fg" href="https://github.com/AlgofootPrint/tripwire" target="_blank" rel="noreferrer">
            <Code2 size={13} aria-hidden /> Source
          </a>
        </span>
      </footer>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      t: "Set your tripwire",
      d: "Pick your market, your side and your liquidation price, or import an open Pacifica position. Choose a payout and how long you need cover.",
    },
    {
      t: "Pay a priced premium",
      d: "The program prices the chance of a touch on chain from the live Pyth price and the market's volatility, and charges the oracle's uncertainty to the buyer. Underwriters fully back every payout.",
    },
    {
      t: "Get paid on a touch",
      d: "If Pyth's price on Solana reaches your trigger before expiry, anyone can fire the payout, and a keeper does it automatically. USDC lands in your wallet, even if your perp venue already liquidated you.",
    },
  ];
  return (
    <section className="mt-14" aria-labelledby="how-title">
      <h2 id="how-title" className="text-xl font-semibold">How it works</h2>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.t} className="card p-5">
            <span className="font-mono text-[13px] text-wire">0{i + 1}</span>
            <h3 className="mt-2 text-[16px] font-semibold">{s.t}</h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{s.d}</p>
          </li>
        ))}
      </ol>
      <details className="card mt-3 p-5 text-[14px] text-muted">
        <summary className="font-medium text-fg">What exactly is guaranteed, and what isn't</summary>
        <ul className="mt-3 grid list-disc gap-1.5 pl-5">
          <li>A cover is a binary touch market: YES pays the full payout if the Pyth price account on Solana shows the price at or beyond the trigger at any update inside the cover window. The program checks the account is owned by the Pyth receiver, fully Wormhole-verified, for the right feed, and published inside the window.</li>
          <li>Touches are detected from Pyth's on-chain updates. A wick that happens entirely between two updates is not a touch.</li>
          <li>Pricing uses a driftless lognormal touch probability with a per-market volatility set by the operator, plus a spread and a minimum premium. It is a model, not a guarantee of fair value.</li>
          <li>Tripwire is independent of your perp venue: it pays on the oracle touch whether or not your position was liquidated, and it does not prevent liquidation.</li>
          <li>Devnet only, with test USDC from the in-app faucet. Unaudited.</li>
        </ul>
      </details>
    </section>
  );
}
