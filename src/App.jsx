import React, { useEffect, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Code2, Moon, Sun } from "lucide-react";
import { useTheme } from "./useTheme.js";
import { useTripwire } from "./useTripwire.js";
import { CoverBuilder } from "./components/CoverBuilder.jsx";
import { HeroDemo } from "./components/HeroDemo.jsx";
import { CoverPage } from "./components/CoverPage.jsx";
import { useAlerts } from "./useAlerts.js";
import { useToast } from "./toast.jsx";
import { Mark } from "./components/Mark.jsx";
import { Tick, useTween } from "./components/motion.jsx";
import { Activity, MyCovers, Vault } from "./components/Panels.jsx";
import { CLUSTER, MARKETS, PROGRAM_ID, explorer } from "./config.js";
import { price as fmtPrice, usdc } from "./format.js";

const PAGES = [
  { id: "insure", label: "Insure" },
  { id: "portfolio", label: "Portfolio" },
  { id: "underwrite", label: "Underwrite" },
  { id: "market", label: "Market" },
];

function useRoute() {
  const read = () => {
    const id = window.location.hash.replace(/^#\/?/, "");
    if (/^cover\/[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(id)) return id;
    return PAGES.some((p) => p.id === id) ? id : "insure";
  };
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

export default function App() {
  const state = useTripwire();
  const route = useRoute();
  const toast = useToast();
  const alerts = useAlerts(state, toast);
  const { theme, toggle: toggleTheme } = useTheme();
  const { protocol, prices, account } = state;
  const activeMine = state.myCovers.filter((c) => c.status === 0).length;
  useEffect(() => {
    document.title = route === "insure" ? "Tripwire · Liquidation cover on Solana" : route.startsWith("cover/") ? "Cover · Tripwire" : `${PAGES.find((p) => p.id === route).label} · Tripwire`;
  }, [route]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1240px] flex-col px-4 sm:px-6">
      <header className="sticky top-0 z-40 -mx-4 flex items-center justify-between gap-3 border-b border-line bg-canvas/80 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-6">
          <a href="#/" className="flex items-center gap-2.5" aria-label="Tripwire home">
            <Mark size={30} />
            <span className="display text-[24px] leading-none">Trip<em>wire</em></span>
          </a>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {PAGES.map((p) => (
              <a key={p.id} href={`#/${p.id === "insure" ? "" : p.id}`} className="nav-link" aria-current={route === p.id ? "page" : undefined}>
                {p.label}
                {p.id === "portfolio" && activeMine > 0 && <span className="rounded-md bg-wire px-1.5 text-[11px] font-semibold text-wire-ink">{activeMine}</span>}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-md border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[11px] font-medium text-amber sm:inline">{CLUSTER}</span>
          {account && (
            <span className="hidden font-mono text-[13px] text-muted tabular sm:inline" data-testid="wallet-usdc">
              {usdc(account.usdc)}
            </span>
          )}
          <button
            className="btn-ghost h-9 w-9 px-0"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={theme === "light" ? "Dark mode" : "Light mode"}
            data-testid="theme-toggle"
          >
            {theme === "light" ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
          </button>
          <WalletMultiButton />
        </div>
      </header>
      <nav aria-label="Main (mobile)" className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 py-2 md:hidden">
        {PAGES.map((p) => (
          <a key={p.id} href={`#/${p.id === "insure" ? "" : p.id}`} className="nav-link shrink-0" aria-current={route === p.id ? "page" : undefined}>
            {p.label}
            {p.id === "portfolio" && activeMine > 0 && <span className="rounded-md bg-wire px-1.5 text-[11px] font-semibold text-wire-ink">{activeMine}</span>}
          </a>
        ))}
      </nav>

      <div className="hidden gap-5 py-2.5 text-[13px] sm:flex" aria-label="Live Pyth prices">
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
        {route === "insure" && (
          <>
            <section className="relative grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
              <div className="hero-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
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
                  <a href="#/underwrite" className="btn-ghost h-11 px-5 text-[14px]">Underwrite and earn premiums</a>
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
            <div id="insure" className="scroll-mt-24" />
            <CoverBuilder state={state} />
            <HowItWorks />
          </>
        )}
        {route === "portfolio" && (
          <Page eyebrow="Your protection" title={<>Port<em>folio</em></>} sub="Every cover you hold, how close each trigger is, and what has paid out.">
            <PortfolioSummary state={state} alerts={alerts} />
            <div className="mt-4">
              <MyCovers state={state} />
            </div>
          </Page>
        )}
        {route === "underwrite" && (
          <Page eyebrow="Earn premiums" title={<>Under<em>write</em></>} sub="Back covers with USDC and earn the premiums traders pay. Every payout is fully collateralised by the vault.">
            <Vault state={state} />
          </Page>
        )}
        {route.startsWith("cover/") && <CoverPage state={state} address={route.slice(6)} />}
        {route === "market" && (
          <Page eyebrow="Everything on chain" title={<>Live <em>market</em></>} sub="Every cover written on Tripwire, read directly from Solana.">
            <Activity state={state} />
          </Page>
        )}
      </main>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-[12px] text-faint">
        <span>
          Tripwire runs on Solana {CLUSTER} with test USDC. Unaudited hackathon software: not financial advice, no real funds.
        </span>
        <span className="flex gap-4">
          <a className="hover:text-fg" href={explorer("address", PROGRAM_ID.toBase58())} target="_blank" rel="noreferrer">
            Program {PROGRAM_ID.toBase58().slice(0, 4)}…
          </a>
          <a className="inline-flex items-center gap-1 hover:text-fg" href="https://github.com/AlgofootPrint/Tripwire" target="_blank" rel="noreferrer">
            <Code2 size={13} aria-hidden /> Source
          </a>
        </span>
      </footer>
    </div>
  );
}

function Page({ eyebrow, title, sub, children }) {
  return (
    <section className="py-8 sm:py-10">
      <p className="eyebrow rise">{eyebrow}</p>
      <h1 className="display rise rise-1 mt-3 text-[44px] sm:text-[56px]">{title}</h1>
      <p className="rise rise-2 mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{sub}</p>
      <div className="rise rise-3 mt-7">{children}</div>
    </section>
  );
}

function PortfolioSummary({ state, alerts }) {
  const { myCovers, prices, protocol, wallet } = state;
  if (!wallet.publicKey || !myCovers.length) return null;
  const active = myCovers.filter((c) => c.status === 0);
  const sym = (c) => protocol?.markets?.find((m) => m.address.equals(c.market))?.symbol;
  const distances = active
    .map((c) => {
      const p = prices[sym(c)];
      return p ? Math.abs((c.barrier * 10 ** c.expo) / p.usd - 1) : null;
    })
    .filter((d) => d !== null);
  const closest = distances.length ? Math.min(...distances) : null;
  const stats = [
    ["Active covers", String(active.length)],
    ["Protection in force", usdc(active.reduce((a, c) => a + c.payout, 0))],
    ["Premiums paid", usdc(myCovers.filter((c) => c.status !== 3).reduce((a, c) => a + c.premium, 0))],
    ["Payouts received", usdc(myCovers.filter((c) => c.status === 1).reduce((a, c) => a + c.payout, 0))],
    ["Nearest trigger", closest === null ? "—" : `${(closest * 100).toFixed(2)}% away`],
  ];
  return (
    <div className="card p-5">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-faint">{k}</dt>
            <dd className="mt-1 font-mono text-[18px] tabular">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-[13px] text-muted">Get a warning when a price comes within 2% of one of your triggers.</span>
        <button className="btn-ghost" role="switch" aria-checked={alerts.enabled} onClick={alerts.toggle} data-testid="alerts-toggle">
          <span className={`inline-block h-4 w-7 rounded-full p-0.5 transition-colors ${alerts.enabled ? "bg-safe" : "bg-line-strong"}`} aria-hidden>
            <span className={`block size-3 rounded-full bg-canvas transition-transform ${alerts.enabled ? "translate-x-3" : ""}`} />
          </span>
          Price alerts {alerts.enabled ? "on" : "off"}
        </button>
      </div>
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
      <line x1="0" x2="240" y1="44" y2="44" stroke="#ff5a36" className="wire-stroke" strokeWidth="2" strokeDasharray="6 5" opacity={n === 0 ? 1 : 0.5} />
      {n === 0 && (
        <>
          <path d="M0 22 C40 16 70 30 110 20 S180 12 240 18" fill="none" stroke="#eceef1" className="ink-stroke" strokeOpacity="0.55" strokeWidth="2" />
          <rect x="196" y="35" width="44" height="18" rx="5" fill="#ff5a36" className="wire-fill" />
          <text x="218" y="48" textAnchor="middle" fill="#1a0703" className="wireink-fill" fontSize="10" fontWeight="600" fontFamily="var(--font-mono)">LIQ</text>
        </>
      )}
      {n === 1 && (
        <>
          <path d="M0 22 C40 16 70 30 110 20 S180 12 240 18" fill="none" stroke="#eceef1" className="ink-stroke" strokeOpacity="0.35" strokeWidth="2" />
          <rect x="0" y="4" width="240" height="6" rx="3" fill="rgb(255 255 255 / 0.06)" className="meter-track" />
          <rect x="0" y="4" width="62" height="6" rx="3" fill="#f4b860" className="amber-fill" />
          <text x="70" y="10" fill="#f4b860" className="amber-fill" fontSize="10" fontFamily="var(--font-mono)" dominantBaseline="middle">p(touch)</text>
        </>
      )}
      {n === 2 && (
        <>
          <path d="M0 18 C40 14 70 22 100 20 L128 52 L146 26 S200 18 240 22" fill="none" stroke="#eceef1" className="ink-stroke" strokeOpacity="0.7" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="121" cy="44" r="5" fill="#ff5a36" className="wire-fill" />
          <rect x="160" y="2" width="80" height="24" rx="6" fill="rgb(194 242 95 / 0.12)" stroke="rgb(194 242 95 / 0.45)" />
          <text x="200" y="18" textAnchor="middle" fill="#c2f25f" className="safe-fill" fontSize="11" fontWeight="600" fontFamily="var(--font-mono)">PAID</text>
        </>
      )}
    </svg>
  );
}

const FAQ = [
  ["Do I get paid if I'm liquidated?", "Tripwire pays when the price reaches your trigger, not when your exchange acts. Set the trigger at your liquidation price (import your Pacifica position, copy it from your exchange, or estimate it from your leverage) and the two line up."],
  ["Why is my premium so cheap, or so expensive?", "The premium is the chance of the price reaching your trigger before the cover ends, plus a small margin. Far triggers and short covers are cheap because they rarely pay; close triggers, long covers and wild markets cost more. The minimum premium is 0.25% of the payout: if you see it, the cover is a long shot."],
  ["When does my cover start?", "At the next Pyth price update after you buy, usually within a minute. If that update already shows the price past your trigger, the cover is cancelled and your premium refunded, so nobody can buy cover on a move that has already happened."],
  ["Is the money really there?", "Yes. When you buy, the program locks your full payout inside the underwriter vault on Solana. The vault refuses new cover beyond 80% of its funds, and underwriters cannot withdraw money that backs open covers."],
  ["Who pays me, and do I need to claim?", "The payout comes from the underwriter vault. A keeper fires it automatically within seconds of a touch. Anyone can also trigger it, and Portfolio shows a claim button if a touch is live."],
  ["How is this different from a stop-loss?", "A stop-loss sells into the same falling, thin market and can fill badly or late. Tripwire pays a fixed amount you chose in advance, in USDC, whatever happens to your position."],
  ["Is this real money?", "Not yet. Tripwire runs on Solana devnet with test USDC from the in-app faucet. The program is unaudited hackathon software."],
];

function Faq() {
  return (
    <div className="mt-10">
      <p className="eyebrow">Questions</p>
      <h2 className="display mt-2 text-[34px] sm:text-[42px]">Good to <em>know</em></h2>
      <div className="mt-4 grid gap-2">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-0">
            <summary className="flex items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium">
              {q}
              <span className="text-faint transition-transform group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="px-5 pb-5 text-[14px] leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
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
    <section className="mt-16" aria-labelledby="how-title">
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
      <Faq />
    </section>
  );
}
