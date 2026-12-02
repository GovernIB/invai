import { AdministrativeUnit, AdministrativeUnitTreeNode } from './administrative-units.model';
import {
  allExpandedAdministrativeUnits,
  buildAdministrativeUnitForest,
  defaultExpandedAdministrativeUnits,
  flattenAdministrativeUnitTree,
  visibleAdministrativeUnitRows,
} from './administrative-units.tree';

const unit = (code: string, parentCode: string | null, level = 1): AdministrativeUnit => ({
  code,
  name: code,
  parentCode,
  level,
});

// Loaded as the server sorts them, by name: children before their parents and mixed levels.
const GOVERN = unit('GOV', 'A99999999', 1);
const EDUCACIO = unit('EDU', 'GOV', 2);
const SALUT = unit('SAL', 'GOV', 2);
const ESCOLA = unit('ESC', 'EDU', 3);
const HOSPITAL = unit('HOS', 'SAL', 3);
const LOADED = [ESCOLA, EDUCACIO, GOVERN, HOSPITAL, SALUT];

const codes = (rows: { unit: AdministrativeUnit }[]) => rows.map((row) => row.unit.code);

describe('administrative units tree', () => {
  it('hangs every unit from its loaded superior unit, keeping the loaded order among siblings', () => {
    const forest = buildAdministrativeUnitForest(LOADED);

    expect(codes(forest.roots.map((root) => ({ unit: root })))).toEqual(['GOV']);
    expect(forest.children.get('GOV')).toEqual([EDUCACIO, SALUT]);
    expect(forest.children.get('EDU')).toEqual([ESCOLA]);
    expect(forest.children.has('ESC')).toBe(false);
  });

  it('shows the children of the expanded units only, with their depth', () => {
    const forest = buildAdministrativeUnitForest(LOADED);
    const rows = visibleAdministrativeUnitRows(forest, new Set(['GOV', 'SAL']));

    expect(
      rows.map(({ unit, depth, hasChildren, expanded }) => [
        unit.code,
        depth,
        hasChildren,
        expanded,
      ]),
    ).toEqual([
      ['GOV', 0, true, true],
      ['EDU', 1, true, false],
      ['SAL', 1, true, true],
      ['HOS', 2, false, false],
    ]);
  });

  it('starts with the roots that have children expanded', () => {
    const forest = buildAdministrativeUnitForest(LOADED);

    expect(defaultExpandedAdministrativeUnits(forest)).toEqual(new Set(['GOV']));
    expect(
      codes(visibleAdministrativeUnitRows(forest, defaultExpandedAdministrativeUnits(forest))),
    ).toEqual(['GOV', 'EDU', 'SAL']);
  });

  it('lists a unit whose superior unit was not loaded as a root, like a page of search results', () => {
    const forest = buildAdministrativeUnitForest([HOSPITAL, ESCOLA, EDUCACIO]);

    expect(codes(visibleAdministrativeUnitRows(forest, new Set(['EDU'])))).toEqual([
      'HOS',
      'EDU',
      'ESC',
    ]);
  });

  it('keeps one row per code and still lists units caught in a loop of superior units', () => {
    const loopA = unit('LA', 'LB');
    const loopB = unit('LB', 'LA');
    const forest = buildAdministrativeUnitForest([
      GOVERN,
      { ...GOVERN, name: 'Duplicate' },
      loopA,
      loopB,
      unit('SELF', 'SELF'),
    ]);
    const rows = visibleAdministrativeUnitRows(forest, new Set(['LA', 'LB']));

    expect(codes(rows)).toEqual(['GOV', 'SELF', 'LA', 'LB']);
    expect(rows[0].unit.name).toBe('GOV');
    expect(rows.map((row) => row.depth)).toEqual([0, 0, 0, 1]);
  });

  it('opens every unit with children on demand, as after a search', () => {
    const forest = buildAdministrativeUnitForest(LOADED);

    expect(allExpandedAdministrativeUnits(forest)).toEqual(new Set(['GOV', 'EDU', 'SAL']));
    expect(
      codes(visibleAdministrativeUnitRows(forest, allExpandedAdministrativeUnits(forest))),
    ).toEqual(['GOV', 'EDU', 'ESC', 'SAL', 'HOS']);
  });

  describe('whole tree of the back-end', () => {
    const node = (
      base: AdministrativeUnit,
      children: AdministrativeUnitTreeNode[] = [],
    ): AdministrativeUnitTreeNode => ({ ...base, children });
    const TREE = [node(GOVERN, [node(EDUCACIO, [node(ESCOLA)]), node(SALUT, [node(HOSPITAL)])])];

    it('flattens each unit before the ones below it, without their children', () => {
      const units = flattenAdministrativeUnitTree(TREE);

      expect(units).toEqual([GOVERN, EDUCACIO, ESCOLA, SALUT, HOSPITAL]);
      expect(units.some((unit) => 'children' in unit)).toBe(false);
    });

    it('rebuilds the same tree, keeping the order of the server among siblings', () => {
      const forest = buildAdministrativeUnitForest(flattenAdministrativeUnitTree(TREE));

      expect(forest.roots).toEqual([GOVERN]);
      expect(forest.children.get('GOV')).toEqual([EDUCACIO, SALUT]);
      expect(forest.children.get('SAL')).toEqual([HOSPITAL]);
    });

    it('takes an empty tree, and a node with no children list', () => {
      expect(flattenAdministrativeUnitTree([])).toEqual([]);
      expect(
        flattenAdministrativeUnitTree([
          { ...GOVERN, children: undefined as unknown as AdministrativeUnitTreeNode[] },
        ]),
      ).toEqual([GOVERN]);
    });
  });
});
