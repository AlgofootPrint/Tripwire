import React, { useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Code2 } from "lucide-react";
import { useTripwire } from "./useTripwire.js";
import { CoverBuilder } from "./components/CoverBuilder.jsx";
import { HeroDemo } from "./components/HeroDemo.jsx";
import { Mark } from "./components/Mark.jsx";
import { Tick, useTween } from "./components/motion.jsx";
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
          <Mark size={32} />
          <span className="display text-[26px] leading-none">Trip<em>wire</em></span>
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
            <Tick value={prices[m.symbol]?.usd} className="font-mono tabular">{prices[m.symbol] ? fmtPrice(prices[m.symbol].usd) : "—"}</Tick>
          </span>
        ))}
        <span className="ml-auto text-faint">Prices: Pyth oracle accounts on Solana</span>
      </div>

      {state.payouts.map((c) => (
        <div key={c.address.toBase58()} role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-safe/40 bg-panel p-4 shadow-2xl sm:inset-x-auto sm:right-6" data-testid="payout-toast">
          <Mark size={40} className="shrink-0" />
          <span className="flex-1 text-[14px]">
            <strong className="block text-safe">Tripwire hit: {usdc(c.payout)} paid</strong>
            <span className="text-muted">The price touched your trigger. The payout is already in your wallet.</span>
          </span>
          <button className="btn-ghost h-8" onClick={() => state.dismissPayout(c.address)}>Close</button>
        </div>
      ))}
      <main className="flex-1">
        <section className="grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div>
            <p className="eyebrow rise">Liquidation cover · Solana</p>
            <h1 className="display rise rise-1 mt-4 text-[52px] sm:text-[76px]">
              Your liquidation, <em>insured.</em>
            </h1>
            <p className="rise rise-2 mt-5 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[18px]">
              Set a tripwire at your perp liquidation price. If the market touches it before your cover ends, Tripwire pays you
              in seconds, proven by the Pyth price on Solana. No claims, no committee.
            </p>
            <div className="rise rise-3 mt-7 flex flex-wrap gap-2.5">
              <a href="#insure" className="btn-primary h-11 w-auto px-5">Insure a position</a>
              <button className="btn-ghost h-11 px-5 text-[14px]" onClick={() => { setTab("vault"); document.getElementById("views")?.scrollIntoView({ behavior: "smooth" }); }}>
                Underwrite and earn premiums
              </button>
            </div>
            <dl className="rise rise-4 mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
              <HeroStat label="Covers written" value={protocol?.deployed ? protocol.config.coverCount : null} format={(v) => String(Math.round(v))} />
              <HeroStat label="Paid to traders" value={protocol?.deployed ? protocol.config.totalPayouts : null} format={(v) => usdc(v)} />
              <HeroStat label="Vault backing" value={protocol?.deployed ? protocol.vaultAmount : null} format={(v) => usdc(v)} />
            </dl>
          </div>
          <div className="rise rise-2">
            <HeroDemo />
          </div>
        </section>

        <div id="insure" className="scroll-mt-6" />
        <CoverBuilder state={state} onBought={() => setTab("mine")} />

        <section id="views" className="mt-10 scroll-mt-6" aria-label="Covers and vault">
          <div role="tablist" aria-label="Views" className="mb-4 flex gap-1 border-b border-line">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                id={`tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`-mb-px whitespace-nowrap border-b-2 px-2.5 py-2.5 text-[14px] font-medium transition-colors sm:px-3 ${tab === t.id ? "border-wire text-fg" : "border-transparent text-muted hover:text-fg"}`}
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

function HeroStat({ label, value, format }) {
  const v = useTween(value ?? 0);
  return (
    <div>
      <dt className="text-[12px] text-faint">{label}</dt>
      <dd className="mt-1 font-mono text-[17px] tabular">{value == null ? "—" : format(v)}</dd>
    </div>
  );
}

/** Tiny wire-motif illustrations for the three steps. */
function StepArt({ n }) {
  return (
    <svg viewBox="0 0 240 64" preserveAspectRatio="xMinYMid meet" className="mb-4 h-16 w-full max-w-[300px]" aria-hidden="true">
      <line x1="0" x2="240" y1="44" y2="44" stroke="#ff5a36" strokeWidth="2" strokeDasharray="6 5" opacity={n === 0 ? 1 : 0.5} />
      {n === 0 && (
        <>
          <path d="M0 22 C40 16 70 30 110 20 S180 12 240 18" fill="none" stroke="#eceef1" strokeOpacity="0.55" strokeWidth="2" />
          <rect x="196" y="35" width="44" height="18" rx="5" fill="#ff5a36" />
          <text x="218" y="48" textAnchor="middle" fill="#1a0703" fontSize="10" fontWeight="600" fontFamily="var(--font-mono)">LIQ</text>
        </>
      )}
      {n === 1 && (
        <>
          <path d="M0 22 C40 16 70 30 110 20 S180 12 240 18" fill="none" stroke="#eceef1" strokeOpacity="0.35" strokeWidth="2" />
          <rect x="0" y="4" width="240" height="6" rx="3" fill="rgb(255 255 255 / 0.06)" />
          <rect x="0" y="4" width="62" height="6" rx="3" fill="#f4b860" />
          <text x="70" y="10" fill="#f4b860" fontSize="10" fontFamily="var(--font-mono)" dominantBaseline="middle">p(touch)</text>
        </>
      )}
      {n === 2 && (
        <>
          <path d="M0 18 C40 14 70 22 100 20 L128 52 L146 26 S200 18 240 22" fill="none" stroke="#eceef1" strokeOpacity="0.7" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="121" cy="44" r="5" fill="#ff5a36" />
          <rect x="160" y="2" width="80" height="24" rx="6" fill="rgb(194 242 95 / 0.12)" stroke="rgb(194 242 95 / 0.45)" />
          <text x="200" y="18" textAnchor="middle" fill="#c2f25f" fontSize="11" fontWeight="600" fontFamily="var(--font-mono)">PAID</text>
        </>
      )}
    </svg>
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
      <p className="eyebrow">Three steps</p>
      <h2 id="how-title" className="display mt-2 text-[34px] sm:text-[42px]">How it <em>works</em></h2>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.t} className="card p-5">
            <StepArt n={i} />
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
