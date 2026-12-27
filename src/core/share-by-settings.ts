import { sameSettings } from "../config/copy-settings.js";

/**
 * How many parts can be found again at one time. Making or reading a `WeakRef`
 * keeps its target in memory until the running job ends, so without a limit a
 * loop that builds many different generators would hold the tables of them all.
 * A part over the limit works the same but is not shared. Some server runtimes
 * have no `WeakRef`, and nothing is shared there.
 */
const MAX_FINDABLE = typeof WeakRef === "undefined" ? 0 : 4;

/**
 * Make `build` return the part it already built from equal settings, for as
 * long as something still uses that part. Settings must be copies that nothing
 * edits, and `build` must depend on them alone. Whoever uses a part has to hold
 * the returned object itself, not only what is inside it.
 */
export function shareBySettings<Settings extends object, Part extends object>(
  build: (settings: Settings) => Part,
): (settings: Settings) => Part {
  const settingsOf = new WeakMap<Part, Settings>();
  let findable: WeakRef<Part>[] = [];
  return (settings) => {
    findable = findable.filter((ref) => ref.deref());
    for (const ref of findable) {
      const part = ref.deref()!;
      if (sameSettings(settingsOf.get(part), settings)) return part;
    }
    const part = build(settings);
    if (findable.length < MAX_FINDABLE) {
      settingsOf.set(part, settings);
      findable.push(new WeakRef(part));
    }
    return part;
  };
}
