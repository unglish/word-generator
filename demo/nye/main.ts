import { NEW_YEAR, yearRungIn } from "../yule/edition.ts";
import { setStage } from "../yule/stage.ts";
import { CITIES, CITY_ICONS } from "./cities.ts";
import { mountCountdown } from "./countdown.ts";
import { drawNeonDedication, neonReady } from "./dedicationArt.ts";
import { NOTES } from "./notes.ts";
import { paintFireworks } from "./fireworks.ts";

setStage({
  edition: NEW_YEAR,
  cities: CITIES,
  icons: CITY_ICONS,
  sky: paintFireworks,
  falling: "confetti",
  dedication: { draw: drawNeonDedication, ready: neonReady },
  notes: NOTES,
  midnight: (celebrate) => mountCountdown(document.getElementById("tv-title")!, celebrate),
  figures: () => import("./revelers.ts").then((m) => m.reveler),
});
for (const el of document.querySelectorAll("[data-new-year]")) el.textContent = String(yearRungIn(new Date()));

// The page script reads the stage as it starts, so it has to load after this.
void import("../yule/main.ts");
