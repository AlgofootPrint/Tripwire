import React, { useEffect, useMemo, useState } from "react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { DemoWalletName } from "../demoWallet.js";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CandlestickChart, Check, Download, LineChart, Loader2, Maximize2, ShieldCheck, X as XIcon, Zap } from "lucide-react";
import { MARKETS, explorer } from "../config.js";
import { quotePremium } from "../pricing.js";
import { buyCover, claimFaucet, friendlyError } from "../chain.js";
import { fetchCandles, fetchPacificaPositions } from "../pacifica.js";
import { realisedVol } from "../pricing.js";
import { USDC, duration as fmtDuration, pct, price as fmtPrice, usd, when } from "../format.js";
import { PriceChart } from "./PriceChart.jsx";
import { Mark } from "./Mark.jsx";
import { coverState } from "./Panels.jsx";
import { Tick } from "./motion.jsx";
import { Sheet } from "./Sheet.jsx";
import { useToast } from "../toast.jsx";

const DURATIONS = [
  { label: "15m", long: "15 minutes", s: 900 },
  { label: "1h", long: "1 hour", s: 3600 },
  { label: "4h", long: "4 hours", s: 4 * 3600 },
  { label: "1d", long: "1 day", s: 86400 },
  { label: "3d", long: "3 days", s: 3 * 86400 },
  { label: "7d", long: "7 days", s: 7 * 86400 },
];
const DEFAULT_CONFIG = { spreadBps: 1000, minPremiumBps: 25, maxUtilizationBps: 8000 };

export function CoverBuilder({ state, onBought }) {
  const { protocol, prices, account, wallet, connection, refresh, allCovers } = state;
  const { setVisible } = useWalletModal();
  const [symbol, setSymbol] = useState("SOL");
  const [side, setSide] = useState("long");
  const [trigger, setTrigger] = useState("");
  const [payout, setPayout] = useState("500");
  const [dur, setDur] = useState(86400);
  const [candles, setCandles] = useState([]);
  const [dayCandles, setDayCandles] = useState([]);
  const [range, setRange] = useState("24h");
  const [chartMode, setChartMode] = useState(() => {
    try {
      return localStorage.getItem("tripwire.chart") === "candles" ? "candles" : "line";
    } catch {
      return "line";
    }
  });
  const [expanded, setExpanded] = useState(false);
  const pickMode = (m) => {
    setChartMode(m);
    try {
      localStorage.setItem("tripwire.chart", m);
    } catch {}
  };
  const [ticks, setTicks] = useState([]);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [imported, setImported] = useState(null);
  const [review, setReview] = useState(false);
  const toast = useToast();

  const market = protocol?.markets?.find((m) => m.symbol === symbol) ?? MARKETS.find((m) => m.symbol === symbol);
  const live = prices[symbol];
  useEffect(() => {
    if (!live) return;
    setTicks((t) => (t.at(-1)?.publishTime === live.publishTime ? t : [...t.slice(-300), { t: live.publishTime * 1000, close: live.usd, publishTime: live.publishTime }]));
  }, [live]);
  const spot = live?.usd;
  const direction = side === "long" ? 0 : 1;
  const config = protocol?.config ?? DEFAULT_CONFIG;
  const volBps = market?.volBps ?? 8000;

  useEffect(() => {
    let cancelled = false;
    setCandles([]);
    setTicks([]);
    const load = () =>
      fetchCandles(symbol, range === "1h" ? 1 : 24, range === "1h" ? "1m" : "15m").then((c) => !cancelled && setCandles(c), () => {});
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [symbol, range]);
  useEffect(() => {
    let cancelled = false;
    fetchCandles(symbol, 24, "15m").then((c) => !cancelled && setDayCandles(c), () => {});
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  // Suggest a trigger 8% away when the market or side changes.
  useEffect(() => {
    if (!spot) return;
    setTrigger((t) => (t === "" ? suggest(spot, side, 0.12) : t));
  }, [spot, side]);

  const triggerNum = Number(trigger);
  const payoutNum = Number(payout);
  const quote = useMemo(() => {
    if (!live || !(triggerNum > 0) || !(payoutNum >= 1)) return null;
    const scale = 10 ** -live.expo;
    return quotePremium({
      direction,
      price: live.price,
      conf: live.conf,
      barrier: Math.round(triggerNum * scale),
      duration: dur,
      volBps,
      spreadBps: config.spreadBps,
      minPremiumBps: config.minPremiumBps,
      payout: Math.round(payoutNum * USDC),
    });
  }, [live, triggerNum, payoutNum, direction, dur, volBps, config.spreadBps, config.minPremiumBps]);

  const endsAt = Math.floor(Date.now() / 1000) + dur;
  const durLong = DURATIONS.find((d) => d.s === dur)?.long ?? fmtDuration(dur);
  const signedDist = spot && triggerNum > 0 ? (triggerNum / spot - 1) * 100 : null;
  const atFloor = quote && !quote.error && quote.premium <= Math.ceil(Math.round(payoutNum * USDC) * (config.minPremiumBps / 10_000)) + 1;
  const offLiq =
    imported && imported.symbol === symbol && imported.side === side && triggerNum > 0 && Math.abs(triggerNum / imported.liquidation - 1) > 0.005
      ? imported
      : null;
  const realised = useMemo(() => realisedVol(dayCandles.map((c) => c.close), 900), [dayCandles]);
  const series = useMemo(() => {
    const lastCandle = candles.at(-1)?.t ?? 0;
    return [...candles, ...ticks.filter((k) => k.t > lastCandle)];
  }, [candles, ticks]);
  const myLines = (state.myCovers ?? [])
    .filter((c) => c.status === 0 && protocol?.markets?.find((m) => m.symbol === symbol)?.address.equals(c.market))
    .map((c) => c.barrier * 10 ** c.expo);
  const distance = spot && triggerNum > 0 ? Math.abs(triggerNum / spot - 1) : null;
  const capacity = protocol?.deployed ? Math.max(0, (protocol.vaultAmount * config.maxUtilizationBps) / 10_000 - protocol.config.locked) : null;
  const maxPayout = market?.maxPayout ?? 10_000 * USDC;
  const payoutBase = Math.round(payoutNum * USDC);
  const overCapacity = capacity !== null && payoutBase > capacity;
  const stale = live && Date.now() / 1000 - live.publishTime > 170;

  let blocker = null;
  if (!protocol) blocker = "Loading…";
  else if (!protocol.deployed) blocker = "Program is not deployed yet";
  else if (!quote) blocker = "Enter a trigger price and payout";
  else if (quote.error) blocker = quote.error;
  else if (payoutBase > maxPayout) blocker = `Max payout is ${usd(maxPayout / USDC)}`;
  else if (overCapacity) blocker = `Vault capacity left: ${usd(capacity / USDC)}`;
  else if (stale) blocker = "Waiting for a fresh Pyth price…";

  async function getGas() {
    setBusy("gas");
    setNotice(null);
    try {
      const r = await toast.track("Topping up devnet SOL", async () => {
        const res = await fetch("/api/airdrop", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: wallet.publicKey.toBase58() }) });
        const b = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error(b.error || "Top-up failed."), { friendly: b.error || "Top-up failed." });
        return b;
      }, { title: "Devnet SOL added", body: "Enough for fees. Next: get test USDC." });
      setNotice({ ok: true, text: "Devnet SOL for fees added. Next: get test USDC.", sig: r.signature });
      refresh();
    } catch (e) {
      setNotice({ ok: false, text: `${e.message} You can also get devnet SOL at faucet.solana.com.` });
    } finally {
      setBusy(null);
    }
  }

  async function getUsdc() {
    setBusy("faucet");
    setNotice(null);
    try {
      const sig = await toast.track("Minting test USDC", async () => {
        try {
          return await claimFaucet(connection, wallet);
        } catch (e) {
          e.friendly = friendlyError(e);
          throw e;
        }
      }, { title: "1,000 test USDC added", body: "You're ready to buy cover." });
      setNotice({ ok: true, text: "1,000 test USDC added to your wallet.", sig });
      refresh();
    } catch (e) {
      setNotice({ ok: false, text: friendlyError(e) });
    } finally {
      setBusy(null);
    }
  }

  async function buy() {
    if (!wallet.publicKey) return setVisible(true);
    setReview(false);
    setBusy("buy");
    setNotice(null);
    try {
      const scale = 10 ** -live.expo;
      const { signature } = await toast.track(`Buying ${symbol} cover`, async () => {
        try {
          return await buyCover(connection, wallet, {
        market,
        direction,
        barrier: Math.round(triggerNum * scale),
        expiry: Math.floor(Date.now() / 1000) + dur,
        payout: payoutBase,
        maxPremium: Math.ceil(quote.premium * 1.05) + 10_000,
          });
        } catch (e) {
          e.friendly = friendlyError(e);
          throw e;
        }
      }, { title: "Cover bought", body: `Pays ${usd(payoutNum)} if ${symbol} reaches ${fmtPrice(triggerNum)}. Starts at the next Pyth update.` });
      setNotice({ ok: true, kind: "bought", symbol, side, trigger: triggerNum, payout: payoutNum, premium: quote.premium / USDC, ends: Math.floor(Date.now() / 1000) + dur, text: `Covered. If ${symbol} touches ${fmtPrice(triggerNum)} in the next ${DURATIONS.find((d) => d.s === dur)?.long ?? fmtDuration(dur)}, ${usd(payoutNum)} is paid to your wallet automatically.`, sig: signature });
      refresh();
      onBought?.();
    } catch (e) {
      setNotice({ ok: false, text: friendlyError(e) });
    } finally {
      setBusy(null);
    }
  }

  const needsGas = wallet.publicKey && account && account.sol < 5_000_000;
  const needsUsdc = wallet.publicKey && account && quote?.premium && account.usdc < quote.premium;
  const step = !wallet.publicKey ? 1 : needsGas ? 2 : needsUsdc ? 3 : 4;

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start" aria-labelledby="cover-title">
      <div className="card flex min-w-0 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Market" className="flex gap-1.5">
            {MARKETS.map((m) => (
              <button
                key={m.symbol}
                className="chip"
                aria-pressed={m.symbol === symbol}
                onClick={() => {
                  setSymbol(m.symbol);
                  setTrigger("");
                }}
              >
                {m.symbol}
              </button>
            ))}
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-semibold tabular" data-testid="live-price">
              <Tick value={spot}>{spot ? fmtPrice(spot) : "—"}</Tick>
            </div>
            <div className="text-[12px] text-faint">
              Pyth on Solana · {live ? `updated ${Math.max(0, Math.round(Date.now() / 1000 - live.publishTime))}s ago` : "connecting"}
            </div>
          </div>
        </div>
        <div className="mt-3">
          <ChartToolbar range={range} setRange={setRange} mode={chartMode} setMode={pickMode} onExpand={() => setExpanded(true)} />
          <PriceChart
            candles={chartMode === "candles" ? candles : series}
            mode={chartMode}
            live={spot}
            barrier={triggerNum}
            direction={direction}
            symbol={symbol}
            rangeLabel={range === "1h" ? "1h ago" : "24h ago"}
            onBarrierChange={(p) => setTrigger(String(roundPrice(p)))}
            covers={myLines}
          />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[13px] sm:grid-cols-4">
          <Stat label="Distance to trigger" value={distance === null ? "—" : pct(distance, 2)} />
          <Stat label="Pricing volatility" value={pct(volBps / 10_000, 0)} hint="Annualised, set per market" />
          <Stat label="Realised (24h)" value={realised ? pct(realised, 0) : "—"} hint="From Pacifica 15m candles" />
          <Stat label="Oracle confidence" value={live ? `± ${fmtPrice(live.confUsd)}` : "—"} />
        </dl>
        {quote && !quote.error && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="scenario">
            <div className="rounded-xl border border-line bg-sunken p-4">
              <div className="label">If {symbol} touches {fmtPrice(triggerNum)}: without cover</div>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                Your {side} is liquidated. The margin behind it is gone, and you find out after the fact.
              </p>
            </div>
            <div className="rounded-xl border border-wire/30 bg-wire-soft p-4">
              <div className="label text-wire">With Tripwire</div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular">+{usd(payoutNum - quote.premium / USDC)}</p>
              <p className="mt-1 text-[13px] text-muted">
                {usd(payoutNum)} lands in your wallet, net of the {usd(quote.premium / USDC)} premium:{" "}
                <span className="text-fg">{payoutNum / (quote.premium / USDC) > 100 ? "over 100" : (payoutNum / (quote.premium / USDC)).toFixed(1)}×</span> what you paid.
              </p>
            </div>
          </div>
        )}
        <Latest covers={allCovers} protocol={protocol} prices={prices} />
      </div>

      <div className="card flex min-w-0 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cover-title" className="text-lg font-semibold">Insure a position</h2>
          <button className="btn-ghost" onClick={() => setImportOpen((v) => !v)} aria-expanded={importOpen}>
            <Download size={14} aria-hidden /> Import from Pacifica
          </button>
        </div>
        <p className="-mt-2 text-[12px] leading-relaxed text-faint">
          Works with a position on any venue (Phoenix, Pacifica, Drift, Jupiter): enter its liquidation price, or import a Pacifica position.
        </p>
        {importOpen && (
          <ImportPositions
            onPick={(p) => {
              setSymbol(p.symbol);
              setSide(p.side);
              setTrigger(String(roundPrice(p.liquidation)));
              setPayout(String(Math.max(1, Math.round(p.margin))));
              setImported({ symbol: p.symbol, side: p.side, liquidation: p.liquidation, margin: p.margin });
              setImportOpen(false);
            }}
          />
        )}

        <div role="group" aria-label="Your position" className="grid grid-cols-2 gap-2">
          <SideButton active={side === "long"} onClick={() => { setSide("long"); setTrigger(spot ? suggest(spot, "long", 0.08) : ""); }} icon={<ArrowDownRight size={16} aria-hidden />} title="I'm long" sub="Pays if the price falls to your trigger" />
          <SideButton active={side === "short"} onClick={() => { setSide("short"); setTrigger(spot ? suggest(spot, "short", 0.08) : ""); }} icon={<ArrowUpRight size={16} aria-hidden />} title="I'm short" sub="Pays if the price rises to your trigger" />
        </div>

        <label className="grid gap-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="label">Trigger (your liquidation)</span>
            <span className="whitespace-nowrap text-[11px] text-faint">or drag the wire</span>
          </span>
          <input className="field" inputMode="decimal" value={trigger} onChange={(e) => setTrigger(e.target.value.replace(/[^0-9.]/g, ""))} aria-describedby="trigger-help" />
          <LiqCalculator
            spot={spot}
            side={side}
            onUse={(liq) => {
              setTrigger(String(roundPrice(liq)));
              setImported(null);
            }}
          />
          <span id="trigger-help" className="flex flex-wrap gap-1.5">
            {[0.05, 0.1, 0.12, 0.2].map((d) => (
              <button key={d} className="chip h-7 text-[12px]" onClick={() => spot && setTrigger(suggest(spot, side, d))}>
                {side === "long" ? "−" : "+"}
                {d * 100}%
              </button>
            ))}
          </span>
        </label>

        <label className="grid gap-1.5">
          <span className="label">Payout if touched (USDC)</span>
          <input className="field" inputMode="decimal" value={payout} onChange={(e) => setPayout(e.target.value.replace(/[^0-9.]/g, ""))} />
        </label>

        <div className="grid gap-1.5">
          <span className="label" id="dur-label">Cover for</span>
          <div role="group" aria-labelledby="dur-label" className="grid grid-cols-6 gap-1">
            {DURATIONS.map((d) => (
              <button key={d.s} className="chip justify-center px-0 font-mono" aria-pressed={dur === d.s} aria-label={d.long} onClick={() => setDur(d.s)}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-sunken p-3.5" aria-live="polite">
          {quote && !quote.error ? (
            <>
              <p className="text-[14px] leading-relaxed" data-testid="terms">
                Pays <strong className="font-semibold text-fg">{usd(payoutNum)}</strong> only if {symbol}{" "}
                {side === "long" ? "falls" : "rises"} to <span className="font-mono text-fg">{fmtPrice(triggerNum)}</span>{" "}
                <span className="font-mono text-muted">({signedDist > 0 ? "+" : ""}{signedDist?.toFixed(1)}%)</span> before{" "}
                <span className="text-fg">{when(endsAt)}</span>.
              </p>
              <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-line pt-3">
                <span className="text-[13px] text-muted">Premium</span>
                <span className="font-mono text-2xl font-semibold tabular" data-testid="premium">
                  {usd(quote.premium / USDC)}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-muted">Chance the price gets there (model)</span>
                <span className="font-mono tabular">{quote.probability < 0.0001 ? "<0.01%" : pct(quote.probability, quote.probability < 0.01 ? 2 : 1)}</span>
              </div>
              <div className="meter mt-2" role="img" aria-label={`Touch chance ${pct(quote.probability, 1)}`}>
                <span style={{ width: `${Math.max(2, Math.min(100, quote.probability * 100))}%`, background: quote.probability > 0.5 ? "var(--color-wire)" : quote.probability > 0.15 ? "var(--color-amber)" : "var(--color-safe)" }} />
              </div>
              {atFloor && (
                <div className="callout callout-warn mt-3" role="note">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber" aria-hidden />
                  <span>
                    <strong className="font-semibold">Minimum premium: a long shot.</strong> A move to {fmtPrice(triggerNum)} within {durLong} is very unlikely, so this cover will almost certainly expire unused. Move the trigger closer to your real liquidation or cover for longer.
                  </span>
                </div>
              )}
              {offLiq && (
                <div className="callout callout-warn mt-3" role="note">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber" aria-hidden />
                  <span>
                    Your imported liquidation is <span className="font-mono">{fmtPrice(offLiq.liquidation)}</span>. This cover pays at {fmtPrice(triggerNum)}, not at your liquidation.{" "}
                    <button className="underline underline-offset-4" onClick={() => setTrigger(String(roundPrice(offLiq.liquidation)))}>Use my liquidation price</button>
                  </span>
                </div>
              )}
            </>
          ) : (
            <p className="text-[13px] text-muted">{quote?.error ?? "Set a trigger and payout to see your premium."}</p>
          )}
        </div>

        {protocol?.deployed && step < 4 && <Steps step={step} />}
        {!wallet.publicKey ? (
          <div className="grid gap-2">
            <button className="btn-primary" onClick={() => setVisible(true)}>
              Connect wallet
            </button>
            <button className="btn-ghost h-11" onClick={() => wallet.select(DemoWalletName)} data-testid="demo-wallet">
              <Zap size={15} aria-hidden /> No wallet? Try it instantly with a demo wallet
            </button>
          </div>
        ) : !account ? (
          <button className="btn-primary" disabled>
            <Loader2 className="animate-spin" size={18} aria-hidden /> Checking your wallet…
          </button>
        ) : needsGas ? (
          <button className="btn-primary" onClick={getGas} disabled={busy !== null || !protocol?.deployed} data-testid="get-gas">
            {busy === "gas" ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <Zap size={18} aria-hidden />} Get free devnet SOL for fees
          </button>
        ) : needsUsdc ? (
          <button className="btn-primary" onClick={getUsdc} disabled={busy !== null || !protocol?.deployed}>
            {busy === "faucet" ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <Zap size={18} aria-hidden />} Get 1,000 test USDC
          </button>
        ) : (
          <button className="btn-primary" onClick={() => setReview(true)} disabled={busy !== null || !!blocker} data-testid="buy">
            {busy === "buy" ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <ShieldCheck size={18} aria-hidden />}
            {blocker && blocker !== "Loading…" ? blocker : quote?.premium ? `Review cover · ${usd(quote.premium / USDC)}` : "Review cover"}
          </button>
        )}
        {notice?.kind === "bought" ? (
          <div role="status" className="rounded-xl border border-safe/35 bg-safe-soft p-3.5" data-testid="bought">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-safe">
              <Mark size={20} /> Covered.
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
              <div><dt className="text-faint">Trigger</dt><dd className="font-mono text-fg">{fmtPrice(notice.trigger)}</dd></div>
              <div><dt className="text-faint">Pays</dt><dd className="font-mono text-fg">{usd(notice.payout)}</dd></div>
              <div><dt className="text-faint">Ends</dt><dd className="whitespace-nowrap font-mono text-fg">{when(notice.ends)}</dd></div>
            </dl>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Starts at the next Pyth update, usually within a minute. If {notice.symbol} {notice.side === "long" ? "falls" : "rises"} to the trigger, {usd(notice.payout)} is paid to your wallet automatically.
            </p>
            <div className="mt-2 flex gap-4 text-[12px]">
              <a className="text-fg underline underline-offset-4" href="#/portfolio">See it in your portfolio</a>
              <a className="text-muted underline underline-offset-4" href={explorer("tx", notice.sig)} target="_blank" rel="noreferrer">View transaction</a>
            </div>
          </div>
        ) : notice && (
          <p role={notice.ok ? "status" : "alert"} className={`text-[13px] ${notice.ok ? "text-safe" : "text-wire"}`}>
            {notice.text}{" "}
            {notice.sig && (
              <a className="underline underline-offset-4" href={explorer("tx", notice.sig)} target="_blank" rel="noreferrer">
                View transaction
              </a>
            )}
          </p>
        )}
      </div>
      <Sheet open={expanded} onClose={() => setExpanded(false)} title={`${symbol} · ${range}`} labelledBy="chart-title" wide>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Market" className="flex gap-1.5">
            {MARKETS.map((m) => (
              <button key={m.symbol} className="chip" aria-pressed={m.symbol === symbol} onClick={() => { setSymbol(m.symbol); setTrigger(""); }}>
                {m.symbol}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-xl font-semibold tabular"><Tick value={spot}>{spot ? fmtPrice(spot) : "—"}</Tick></span>
            <ChartToolbar range={range} setRange={setRange} mode={chartMode} setMode={pickMode} />
          </div>
        </div>
        <div className="mt-3">
          <PriceChart
            candles={chartMode === "candles" ? candles : series}
            mode={chartMode}
            live={spot}
            barrier={triggerNum}
            direction={direction}
            symbol={symbol}
            rangeLabel={range === "1h" ? "1h ago" : "24h ago"}
            onBarrierChange={(p) => setTrigger(String(roundPrice(p)))}
            covers={myLines}
            height={typeof window !== "undefined" ? Math.max(320, Math.min(640, window.innerHeight - 260)) : 520}
          />
        </div>
        {quote && !quote.error && (
          <p className="mt-3 text-[13px] text-muted">
            Trigger <span className="font-mono text-wire">{fmtPrice(triggerNum)}</span> ({signedDist > 0 ? "+" : ""}{signedDist?.toFixed(1)}%) · premium{" "}
            <span className="font-mono text-fg">{usd(quote.premium / USDC)}</span> for {usd(payoutNum)} · {durLong}. Drag the wire to adjust.
          </p>
        )}
      </Sheet>
      <Sheet open={review && !!quote && !quote.error} onClose={() => setReview(false)} title="Review cover" labelledBy="review-title">
        {quote && !quote.error && (
          <div className="mt-4 grid gap-4" data-testid="review">
            <p className="text-[15px] leading-relaxed">
              You pay <strong className="font-semibold">{usd(quote.premium / USDC)}</strong>. Tripwire pays you{" "}
              <strong className="font-semibold text-safe">{usd(payoutNum)}</strong> if {symbol} {side === "long" ? "falls" : "rises"} to{" "}
              <span className="font-mono">{fmtPrice(triggerNum)}</span> before {when(endsAt)}.
            </p>
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-sunken p-3.5 text-[13px]">
              <div><dt className="text-faint">Market</dt><dd className="mt-0.5">{symbol} · {side === "long" ? "protects a long" : "protects a short"}</dd></div>
              <div><dt className="text-faint">Trigger</dt><dd className="mt-0.5 font-mono">{fmtPrice(triggerNum)} ({signedDist > 0 ? "+" : ""}{signedDist?.toFixed(1)}%)</dd></div>
              <div><dt className="text-faint">Cover length</dt><dd className="mt-0.5">{durLong}</dd></div>
              <div><dt className="text-faint">Chance of a touch</dt><dd className="mt-0.5 font-mono">{quote.probability < 0.0001 ? "<0.01%" : pct(quote.probability, 1)}</dd></div>
              <div><dt className="text-faint">Premium</dt><dd className="mt-0.5 font-mono">{usd(quote.premium / USDC)}</dd></div>
              <div><dt className="text-faint">Payout</dt><dd className="mt-0.5 font-mono text-safe">{usd(payoutNum)}</dd></div>
            </dl>
            <div className="grid gap-2 text-[13px]">
              <p className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-safe" aria-hidden /> Pays automatically when Pyth's price on Solana reaches the trigger, after the cover starts (the next Pyth update, usually within a minute).</p>
              <p className="flex gap-2"><XIcon size={15} className="mt-0.5 shrink-0 text-wire" aria-hidden /> Does not pay if the price never reaches {fmtPrice(triggerNum)} before {when(endsAt)}, even if your exchange liquidates you at a different price.</p>
              <p className="flex gap-2"><XIcon size={15} className="mt-0.5 shrink-0 text-wire" aria-hidden /> If the first Pyth update already shows the price past the trigger, the cover is cancelled and your premium refunded.</p>
            </div>
            {(atFloor || offLiq) && (
              <div className="callout callout-warn" role="note">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber" aria-hidden />
                <span>{atFloor ? "Long shot: this cover will very likely expire unused." : `This trigger is not your imported liquidation (${fmtPrice(offLiq.liquidation)}).`}</span>
              </div>
            )}
            <div className="grid grid-cols-[1fr_1.4fr] gap-2">
              <button className="btn-ghost h-12 text-[14px]" onClick={() => setReview(false)}>Back</button>
              <button className="btn-primary" onClick={buy} data-testid="confirm-buy">
                <ShieldCheck size={18} aria-hidden /> Confirm and sign
              </button>
            </div>
            <p className="text-center text-[11px] text-faint">Devnet · test USDC · your wallet will ask you to sign one transaction.</p>
          </div>
        )}
      </Sheet>
    </section>
  );
}

/**
 * Liquidation estimate from entry and leverage: an isolated position is
 * liquidated when losses eat the margin down to the maintenance requirement.
 * long:  entry * (1 - 1/L + m)    short: entry * (1 + 1/L - m)
 */
function LiqCalculator({ spot, side, onUse }) {
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState("");
  const [lev, setLev] = useState("10");
  const m = 0.005;
  const e = Number(entry || (spot ? spot.toFixed(spot >= 1000 ? 0 : 2) : 0));
  const L = Number(lev);
  const liq = e > 0 && L >= 1 ? (side === "long" ? e * (1 - 1 / L + m) : e * (1 + 1 / L - m)) : null;
  const valid = liq && liq > 0 && (side === "long" ? liq < spot : liq > spot);
  if (!open)
    return (
      <button type="button" className="justify-self-start text-[12px] text-sky underline-offset-4 hover:underline" onClick={() => setOpen(true)}>
        Don't know your liquidation price? Estimate it from your leverage
      </button>
    );
  return (
    <div className="rounded-xl border border-line bg-sunken p-3 text-[13px]">
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1">
          <span className="text-[11px] text-faint">Entry price</span>
          <input className="field h-9 text-[13px]" inputMode="decimal" placeholder={spot ? spot.toFixed(2) : ""} value={entry} onChange={(ev) => setEntry(ev.target.value.replace(/[^0-9.]/g, ""))} />
        </label>
        <label className="grid gap-1">
          <span className="text-[11px] text-faint">Leverage</span>
          <input className="field h-9 text-[13px]" inputMode="decimal" value={lev} onChange={(ev) => setLev(ev.target.value.replace(/[^0-9.]/g, ""))} />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {[2, 5, 10, 20, 50].map((x) => (
          <button type="button" key={x} className="chip h-7 text-[12px]" aria-pressed={Number(lev) === x} onClick={() => setLev(String(x))}>
            {x}×
          </button>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span>
          Estimated liquidation:{" "}
          <span className="font-mono text-fg">{liq ? fmtPrice(liq) : "—"}</span>
          {liq && spot ? <span className="font-mono text-faint"> ({((liq / spot - 1) * 100).toFixed(1)}%)</span> : null}
        </span>
        <button type="button" className="btn-ghost h-8" disabled={!valid} onClick={() => { onUse(liq); setOpen(false); }}>
          Use it
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-faint">
        An estimate for an isolated {side} (0.5% maintenance margin). Your exchange shows the exact figure; use that if you have it.
        {liq && !valid ? " At this leverage the estimate is already past the current price." : ""}
      </p>
    </div>
  );
}

function ChartToolbar({ range, setRange, mode, setMode, onExpand }) {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-end gap-1">
      <div role="group" aria-label="Chart range" className="flex gap-1">
        {["1h", "24h"].map((r) => (
          <button key={r} className="chip h-7 text-[12px]" aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
        ))}
      </div>
      <span className="mx-1 h-4 w-px bg-line-strong" aria-hidden />
      <div role="group" aria-label="Chart type" className="flex gap-1">
        <button className="chip h-7 px-2" aria-pressed={mode === "line"} onClick={() => setMode("line")} aria-label="Line chart" title="Line">
          <LineChart size={14} aria-hidden />
        </button>
        <button className="chip h-7 px-2" aria-pressed={mode === "candles"} onClick={() => setMode("candles")} aria-label="Candlestick chart" title="Candles">
          <CandlestickChart size={14} aria-hidden />
        </button>
      </div>
      {onExpand && (
        <button className="chip h-7 px-2" onClick={onExpand} aria-label="Expand chart" title="Expand">
          <Maximize2 size={14} aria-hidden />
        </button>
      )}
    </div>
  );
}

function Latest({ covers, protocol, prices }) {
  if (!covers?.length) return null;
  const marketOf = (c) => protocol?.markets?.find((m) => m.address.equals(c.market));
  const sym = (c) => marketOf(c)?.symbol ?? "?";
  const now = Date.now() / 1000;
  const tone = { paid: "text-safe", touched: "text-wire", active: "text-fg", starting: "text-amber", armable: "text-amber" };
  return (
    <div className="mt-5">
      <div className="eyebrow mb-2">Latest on Tripwire</div>
      <ul className="grid gap-1.5">
        {covers.slice(0, 4).map((c) => (
          <li key={c.address.toBase58()}>
            <a href={`#/cover/${c.address.toBase58()}`} className="flex flex-col gap-1 rounded-lg border border-line px-3 py-2 text-[13px] transition-colors hover:border-line-strong hover:bg-raised sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <span className="min-w-0">
              <span className={c.direction === 0 ? "text-sky" : "text-amber"}>{c.direction === 0 ? "Long" : "Short"}</span> {sym(c)} · trigger{" "}
              <span className="font-mono">{fmtPrice(c.barrier * 10 ** c.expo)}</span>
            </span>
            <span className="flex shrink-0 items-center gap-3 font-mono text-[12px]">
              <span className="text-muted">{usd(c.premium / USDC)} → {usd(c.payout / USDC)}</span>
              {(() => {
                const s = coverState(c, prices[sym(c)], now);
                return <span className={`uppercase ${tone[s.key] ?? "text-faint"}`}>{s.label}</span>;
              })()}
            </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Steps({ step }) {
  const items = ["Wallet", "Fees", "Test USDC", "Buy"];
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label="Getting started">
      {items.map((label, i) => {
        const n = i + 1;
        const state = n < step ? "done" : n === step ? "now" : "next";
        return (
          <li key={label} aria-current={state === "now" ? "step" : undefined} className="grid gap-1">
            <span className={`h-1 rounded-full ${state === "done" ? "bg-safe" : state === "now" ? "bg-wire" : "bg-line-strong"}`} />
            <span className={`text-[11px] ${state === "next" ? "text-faint" : "text-muted"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function suggest(spot, side, d) {
  return String(roundPrice(side === "long" ? spot * (1 - d) : spot * (1 + d)));
}
function roundPrice(p) {
  const digits = p >= 1000 ? 0 : p >= 10 ? 2 : 4;
  return Number(p.toFixed(digits));
}

function Stat({ label, value, hint }) {
  return (
    <div title={hint}>
      <dt className="text-[12px] text-faint">{label}</dt>
      <dd className="mt-0.5 font-mono tabular">{value}</dd>
    </div>
  );
}

function SideButton({ active, onClick, icon, title, sub }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border p-3 text-left transition-colors ${active ? "border-wire/50 bg-wire-soft" : "border-line hover:border-line-strong"}`}
    >
      <span className="flex items-center gap-1.5 text-[15px] font-semibold">
        {icon}
        {title}
      </span>
      <span className="mt-0.5 block text-[12px] text-muted">{sub}</span>
    </button>
  );
}

function ImportPositions({ onPick }) {
  const [address, setAddress] = useState("");
  const [state, setState] = useState({ status: "idle" });
  async function load(e) {
    e.preventDefault();
    setState({ status: "loading" });
    try {
      const positions = await fetchPacificaPositions(address, MARKETS.map((m) => m.symbol));
      setState({ status: "ready", positions });
    } catch (err) {
      setState({ status: "error", message: err.message });
    }
  }
  return (
    <div className="rounded-xl border border-line bg-sunken p-3">
      <form onSubmit={load} className="flex gap-2">
        <label className="sr-only" htmlFor="pacifica-address">Pacifica account address</label>
        <input id="pacifica-address" className="field h-9 text-[13px]" placeholder="Pacifica account address" value={address} onChange={(e) => setAddress(e.target.value.trim())} />
        <button className="btn-ghost shrink-0" disabled={state.status === "loading"}>
          {state.status === "loading" ? "Loading…" : "Load"}
        </button>
      </form>
      <p className="mt-2 text-[12px] text-faint">Read-only: reads public positions, nothing is signed.</p>
      {state.status === "error" && <p className="mt-2 text-[13px] text-wire" role="alert">{state.message}</p>}
      {state.status === "ready" && (
        <ul className="mt-2 grid gap-1.5">
          {state.positions.length === 0 && <li className="text-[13px] text-muted">No open positions on this account.</li>}
          {state.positions.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-2 text-[13px]">
              <span>
                <span className="font-medium">{p.side === "long" ? "Long" : "Short"} {p.symbol}</span>{" "}
                <span className="text-muted">· liq {p.liquidation ? fmtPrice(p.liquidation) : "n/a"} · margin {usd(p.margin)}</span>
              </span>
              {p.supported ? (
                <button className="btn-ghost h-7" onClick={() => onPick(p)}>Insure</button>
              ) : (
                <span className="text-[12px] text-faint">{p.liquidation ? "Not listed" : "No liq price"}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
