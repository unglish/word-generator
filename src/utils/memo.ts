/** Build each value the first time its key is asked for. */
export function memo<K, V>(build: (key: K) => V): (key: K) => V {
  const built = new Map<K, V>();
  return (key) => {
    let value = built.get(key);
    if (value === undefined) built.set(key, value = build(key));
    return value;
  };
}
