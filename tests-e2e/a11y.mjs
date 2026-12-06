import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
const BASE = process.env.BASE_URL || "http://127.0.0.1:5180";
const b = await chromium.launch();
let failed = 0;
for (const [w, h, tab] of [[1440, 1000, null], [390, 844, null], [1440, 1000, "Underwrite"], [1440, 1000, "Live market"]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" })).newPage();
  await p.goto(BASE);
  await p.waitForFunction(() => document.querySelector("[data-testid=live-price]")?.textContent.includes("$"), null, { timeout: 30000 });
  if (tab) await p.getByRole("tab", { name: tab }).click();
  await p.waitForTimeout(1500);
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const v = r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0]?.target} ${x.nodes[0]?.failureSummary?.split("\n")[1] ?? ""}`);
  console.log(`${w}px ${tab ?? "home"}: ${v.length ? v.join(" | ") : "0 violations"}`);
  failed += v.length;
}
await b.close();
process.exitCode = failed ? 1 : 0;
