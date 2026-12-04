/**
 * What a listing has unfolded, by the keys of its groups or cells: anything else is folded. A
 * toolbar button unfolds or folds them all at once and the listing one by one.
 */
export type ExpandedKeys = ReadonlySet<string>;

/** Unfolds the key when it is folded and folds it when it is unfolded. */
export function toggleExpandedKey(expanded: ExpandedKeys, key: string): ExpandedKeys {
  const next = new Set(expanded);
  if (!next.delete(key)) next.add(key);
  return next;
}

/** Whether there is something to unfold and all of it already is. */
export function areAllKeysExpanded(expanded: ExpandedKeys, keys: ReadonlySet<string>): boolean {
  return keys.size > 0 && [...keys].every((key) => expanded.has(key));
}

/**
 * Unfolds every key listed, unless they all already are: then folds them all, those a search has
 * left out included.
 */
export function toggleAllExpandedKeys(
  expanded: ExpandedKeys,
  keys: ReadonlySet<string>,
): ExpandedKeys {
  return areAllKeysExpanded(expanded, keys) ? new Set() : new Set([...expanded, ...keys]);
}
