// Only the artwork changes parents. The native button keeps keyboard focus,
// and the karaoke engine keeps positioning its own (moving) destination.
export function mountPlayDisc(disc: HTMLElement) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let flight: Animation | undefined;
  reducedMotion.addEventListener("change", () => flight?.cancel());

  return (destination: HTMLElement, layout: () => void): void => {
    if (destination === disc.parentElement) {
      layout();
      return;
    }

    // Measure before cancelling so a quick Stop reverses from mid-flight.
    const from = reducedMotion.matches ? null : disc.getBoundingClientRect();
    flight?.cancel();
    layout();
    destination.appendChild(disc);
    if (!from?.width || !disc.animate) return;

    const to = disc.getBoundingClientRect();
    if (!to.width) return;
    const dx = from.left - to.left + (from.width - to.width) / 2;
    const dy = from.top - to.top + (from.height - to.height) / 2;
    const scale = from.width / to.width;
    flight = disc.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
        },
        { transform: "none" },
      ],
      { duration: 380, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
  };
}
