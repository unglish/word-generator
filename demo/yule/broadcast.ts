import { dialArt, illustratedFrame, openAir, television } from "./illustrations.ts";
import type { Scene } from "./edition.ts";
import type { Stage } from "./stage.ts";

const icons = [
  "<path d=\"M10 36L36 7M26 5L23 1M31 10L24 9M39 14L45 15M42 9L46 6M7 33L14 39L7 45L1 40Z\"/><path d=\"M23 35L29 18L44 22L40 36M28 24L43 28\"/><ellipse cx=\"19\" cy=\"36\" rx=\"5\" ry=\"3\" fill=\"currentColor\"/><ellipse cx=\"36\" cy=\"37\" rx=\"5\" ry=\"3\" fill=\"currentColor\"/>",
  "<path d=\"M30 5C-1 4-1 45 27 44Q40 44 46 29Q18 36 30 5ZM11 24Q14 29 17 24M20 24Q23 28 24 24M16 34Q19 36 22 34M34 10H42L34 18H43\"/>",
  "<path d=\"M14 37Q17 31 9 21C-2-6 51-6 36 22L30 32L29 39L20 43L15 40ZM15 32L30 31M15 37L29 36M20 31L15 16L23 21L29 16L24 31M4 9L1 6M41 8L47 4M41 23L46 25\"/>",
  "<path d=\"M15 23C-3-7 19-4 22 20C23-8 42-4 31 21C51 30 37 47 19 44C1 42 5 26 15 23ZM16 9L20 19M29 10L26 19M21 36L25 37L23 39Z\"/><circle cx=\"17\" cy=\"31\" r=\"1.4\"/><circle cx=\"29\" cy=\"31\" r=\"1.4\"/>",
  "<path d=\"M9 19L42 8L48 31L15 41ZM10 20L31 27L41 10M15 40L23 25M47 31L33 24M8 26L2 28M10 32L4 34M1 40L10 37\"/>",
];

const christmasIds = ["maestro", "sleeper", "circuit", "fight", "postal"];
function drawings(draw: (i: number) => string) {
  return [0, 1, 2].map((i) => "<span aria-hidden=\"true\" class=\"cel\">" + draw(i) + "</span>").join("");
}
export function mountBroadcast(onChange: (scene: Scene) => void, { edition, cities, icons: ownIcons, figures }: Stage) {
  const SCENES = edition.scenes;
  const ids = SCENES.map((name, i) => cities?.[name] ? "city " + name.toLowerCase().replace(" ", "-") + (cities[name].night ? " night" : "") : christmasIds[i]);
  const stage = document.querySelector<HTMLElement>("#cinema-world")!;
  const set = document.querySelector<HTMLElement>("#broadcast-set")!;
  const picker = document.querySelector<HTMLElement>("#scene-picker")!;
  const art = document.querySelector<HTMLElement>("#scenery")!;
  const channel = document.querySelector<HTMLButtonElement>("#channel")!;
  const playRing = document.querySelector<HTMLElement>("#play-ring")!;
  // The New Year card names the city on show, since its button names the next one.
  const place = document.getElementById("place");
  picker.style.setProperty("--scene-count", String(SCENES.length));
  let dialStep = 0;
  let selected = -1,
    mobile = false,
    extension = 0,
    bleed = 0;
  const play = document.getElementById("play-toggle")!;
  document.getElementById("tune")!.onclick = () => {
    // The title disappears during playback. Keep Stop within keyboard reach.
    play.focus({ preventScroll: true });
    play.click();
  };
  playRing.innerHTML = drawings(dialArt);
  if (!figures) channel.innerHTML = playRing.innerHTML;
  channel.onclick = () => onChange(SCENES[(selected + 1) % SCENES.length]);
  const buttons = SCENES.map((name, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML =
      "<span class=\"icon\">" +
      drawings((frame) => {
        const jitter = [0, -1, 1][frame];
        return (
          "<svg viewBox=\"0 0 50 48\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\"><g transform=\"rotate(" +
          jitter * 3 +
          " 25 24)\">" +
          (ownIcons?.[name] ?? icons[index]).replace(
            /d="([^"]+)"/g,
            (_, d: string) =>
              "d=\"" + d.replace(/\d+/g, (n) => String(+n + jitter * ((+n % 3) - 1) * 0.64)) + "\"",
          ) +
          "</g></svg>"
        );
      }) +
      "</span>";
    btn.append(name);
    btn.onclick = () => onChange(name);
    picker.append(btn);
    return btn;
  });
  function paint(scene: Scene) {
    const next = SCENES.indexOf(scene);
    const small =
      stage.parentElement!.clientWidth < 640 &&
      !matchMedia("(orientation:landscape) and (max-height: 500px)").matches;
    const extraHeight = Number(getComputedStyle(stage).getPropertyValue("--glass-extension"));
    if (small !== mobile || extraHeight !== extension || selected < 0) {
      const tv = (figures ? openAir : television)(small, extraHeight);
      const horizontal = (x: number) => (100 * x) / (small ? 390 : 1000) + "%";
      const vertical = (y: number) => (100 * y) / (540 + extraHeight) + "%";
      set.style.setProperty("--glass-x", horizontal(tv.x + tv.inset));
      set.style.setProperty("--glass-y", vertical(tv.y + tv.inset));
      set.style.setProperty("--glass-width", horizontal(tv.glassWidth));
      set.style.setProperty("--glass-height", vertical(tv.glassHeight));
      set.style.setProperty("--dial", horizontal(tv.dial));
      for (const key of ["play", "channel"] as const) {
        set.style.setProperty(`--${key}-x`, horizontal(tv[key][0]));
        set.style.setProperty(`--${key}-y`, vertical(tv[key][1]));
      }
    }
    if (small !== mobile || next !== selected) stage.className = ids[next] + (small ? " mobile" : "");
    // Extend the scenery in quarter-width increments, without stretching the TV
    // or rebuilding the drawings on every pixel of a resize.
    const uncovered = Math.max(set.offsetLeft, stage.clientWidth - set.offsetLeft - set.clientWidth);
    const extra = set.clientWidth ? uncovered / set.clientWidth : 0;
    const margin = Math.ceil(Math.max(0, extra) * 4) / 4;
    if (selected === next && mobile === small && bleed === margin && extension === extraHeight) return;
    if (selected !== next) {
      // Pick the nearest turn of the dial. The step after the last scene
      // is one click forward, even when the next scene has index zero.
      const turns = selected < 0 ? 0 : Math.round((dialStep - next) / SCENES.length);
      dialStep = next + turns * SCENES.length;
      if (selected >= 0) channel.classList.add("tuning");
      if (!figures) channel.style.rotate = 44 + (360 * dialStep) / SCENES.length + "deg";
      picker.style.setProperty("--scene-index", String(next));
    }
    selected = next;
    mobile = small;
    extension = extraHeight;
    bleed = margin;
    // Only trusted, generated vector paths enter this layer. No message text.
    art.innerHTML = drawings((frame) => illustratedFrame(mobile, selected, frame, bleed, extension, cities?.[scene]));
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === selected)));
    if (place) place.textContent = scene;
    channel.title = "Next scene · " + SCENES[(selected + 1) % SCENES.length];
    channel.setAttribute("aria-label", channel.title);
    if (figures) channel.textContent = `On to ${SCENES[(selected + 1) % SCENES.length]}`;
  }
  const refresh = () => {
    if (selected >= 0) paint(SCENES[selected]);
  };
  // Switching cabinets changes the observed set's aspect ratio. Apply it
  // outside observer delivery so WebKit can finish the current layout.
  const resize = new ResizeObserver(() => requestAnimationFrame(refresh));
  resize.observe(stage.parentElement!);
  resize.observe(set);
  window.addEventListener("resize", refresh);
  return paint;
}
