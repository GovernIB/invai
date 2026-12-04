import {
  areAllKeysExpanded,
  toggleAllExpandedKeys,
  toggleExpandedKey,
} from './expanded-keys.utils';

describe('expanded keys', () => {
  it('unfolds a folded key and folds it again', () => {
    const unfolded = toggleExpandedKey(new Set(['a']), 'b');
    expect([...unfolded]).toEqual(['a', 'b']);
    expect([...toggleExpandedKey(unfolded, 'b')]).toEqual(['a']);
  });

  it('only counts as all unfolded when there is something unfolded', () => {
    expect(areAllKeysExpanded(new Set(['a']), new Set())).toBe(false);
    expect(areAllKeysExpanded(new Set(['a']), new Set(['a', 'b']))).toBe(false);
    expect(areAllKeysExpanded(new Set(['a', 'b', 'c']), new Set(['a', 'b']))).toBe(true);
  });

  it('unfolds the rest of the keys, or folds them all when every one already is', () => {
    const unfolded = toggleAllExpandedKeys(new Set(['old', 'a']), new Set(['a', 'b']));
    expect([...unfolded]).toEqual(['old', 'a', 'b']);
    // The keys a search has left out are folded too.
    expect([...toggleAllExpandedKeys(unfolded, new Set(['a', 'b']))]).toEqual([]);
  });
});
