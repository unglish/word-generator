#!/usr/bin/env node
/**
 * Makes the link preview of a greeting card, demo/yule-og-card.png or demo/nye-og-card.png, from the card's own page,
 * so that it shows the current artwork. Hides the button and the footer.
 *
 *   node scripts/yule-og/capture.mjs [--card=nye]
 */
import { join } from "node:path";
import { CARD, demo, openPage, withDemo } from "../lib/og-capture.mjs";

const card = process.argv.includes("--card=nye") ? "nye" : "yule";
// What would look clickable in a picture, and the carol's name, since the card can sing any carol.
const HIDE_CSS =
  "#spread-joy-btn, #channel:not(.knob), .panel-colophon > *, .transport-status { visibility: hidden !important; }" +
  // A picture cannot count down.
  ".counting .show-name { display: block !important; } .countdown { display: none !important; }";

await withDemo(async (browser, address) => {
  const page = await openPage(browser, `${address}${card}.html`, { viewport: CARD, colorScheme: "dark" });
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: HIDE_CSS });
  // Let the moon, the head on the TV and the snow finish drawing.
  await page.waitForTimeout(4_000);
  const path = join(demo, `${card}-og-card.png`);
  await page.screenshot({ path });
  console.log("Wrote", path);
});
