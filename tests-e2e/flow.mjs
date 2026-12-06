// End-to-end on Solana devnet through the real UI: demo wallet -> fee top-up
// -> test USDC -> buy cover -> cover listed -> underwrite deposit/withdraw.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://127.0.0.1:5180";
const checks = [];
const check = (name, ok) => { assert.ok(ok, name); checks.push(name); console.log("✓", name); };
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(BASE);
  await page.waitForFunction(() => document.querySelector("[data-testid=live-price]")?.textContent.includes("$"), null, { timeout: 30000 });
  check("live Pyth price streams from Solana", true);
  await page.getByTestId("demo-wallet").click();
  await page.getByTestId("get-gas").waitFor({ timeout: 20000 });
  check("demo wallet connects without any extension", true);
  await page.getByTestId("get-gas").click();
  await page.getByText("Devnet SOL for fees added", { exact: false }).waitFor({ timeout: 60000 });
  check("fee sponsor tops up devnet SOL", true);
  await page.getByRole("button", { name: /Get 1,000 test USDC/ }).waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: /Get 1,000 test USDC/ }).click();
  await page.getByText("1,000 test USDC added", { exact: false }).waitFor({ timeout: 60000 });
  check("on-chain faucet mints test USDC", true);
  await page.getByRole("button", { name: "15 minutes" }).click();
  await page.getByRole("button", { name: "−5%" }).click();
  await page.locator("input").nth(1).fill("50");
  const buy = page.getByTestId("buy");
  await page.waitForFunction(() => /Buy cover for/.test(document.querySelector("[data-testid=buy]")?.textContent ?? ""), null, { timeout: 30000 });
  const premiumText = await page.getByTestId("premium").textContent();
  await buy.click();
  await page.getByText("Covered.", { exact: false }).waitFor({ timeout: 60000 });
  check(`cover bought on chain (premium ${premiumText})`, true);
  await page.getByTestId("my-cover").first().waitFor({ timeout: 30000 });
  const card = await page.getByTestId("my-cover").first().innerText();
  check("cover appears in My covers with its payout", card.includes("$50.00") && /Starting|Ready to start|Active|Touched/.test(card));
  await page.getByRole("tab", { name: "Underwrite" }).click();
  await page.locator("input").last().fill("100");
  await page.getByRole("button", { name: "Deposit", exact: true }).click();
  await page.getByText("Deposited.", { exact: false }).waitFor({ timeout: 60000 });
  check("underwriter deposit mints vault shares", true);
  await page.getByRole("button", { name: "Withdraw", exact: true }).click();
  await page.getByText("Withdrawn to your wallet.", { exact: false }).waitFor({ timeout: 60000 });
  check("underwriter withdraws", true);
  await page.getByRole("tab", { name: "Live market" }).click();
  check("live market lists on-chain covers", (await page.locator("tbody tr").count()) > 0);
  check("no page errors", errors.length === 0);
  console.log(JSON.stringify({ passed: checks.length }));
} catch (e) {
  await page.screenshot({ path: `${process.env.TEMP || "/tmp"}/tw-e2e-fail.png`, fullPage: true });
  console.log("FAILED:", e.message.split("\n")[0], "errors:", errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
