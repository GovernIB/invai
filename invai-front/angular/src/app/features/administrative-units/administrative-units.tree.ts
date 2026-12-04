import { AdministrativeUnit, AdministrativeUnitTreeNode } from './administrative-units.model';

/** A unit as a row of the tree: its depth in the loaded tree and whether it shows its children. */
export interface AdministrativeUnitTreeRow {
  unit: AdministrativeUnit;
  /** 0 for a unit whose superior unit is not among the loaded ones. */
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

export interface AdministrativeUnitForest {
  roots: AdministrativeUnit[];
  children: ReadonlyMap<string, AdministrativeUnit[]>;
}

/**
 * Arranges the loaded units by their superior unit. Only the loaded units take part: a unit whose
 * superior unit was not loaded (another page, filtered out, or the root's A99999999) is a root.
 * Siblings keep the order they were loaded in, so the server sort orders each level.
 */
export function buildAdministrativeUnitForest(
  units: AdministrativeUnit[],
): AdministrativeUnitForest {
  const byCode = new Map<string, AdministrativeUnit>();
  units.forEach((unit) => {
    if (!byCode.has(unit.code)) byCode.set(unit.code, unit);
  });

  const children = new Map<string, AdministrativeUnit[]>();
  const roots: AdministrativeUnit[] = [];
  byCode.forEach((unit) => {
    const parentCode = unit.parentCode;
    if (parentCode && parentCode !== unit.code && byCode.has(parentCode)) {
      const siblings = children.get(parentCode);
      if (siblings) siblings.push(unit);
      else children.set(parentCode, [unit]);
    } else {
      roots.push(unit);
    }
  });

  // Units in a loop of superior units reach no root; list the first of each loop as a root.
  const reached = new Set<string>();
  const reach = (unit: AdministrativeUnit): void => {
    if (reached.has(unit.code)) return;
    reached.add(unit.code);
    children.get(unit.code)?.forEach(reach);
  };
  roots.forEach(reach);
  byCode.forEach((unit) => {
    if (reached.has(unit.code)) return;
    roots.push(unit);
    reach(unit);
  });

  return { roots, children };
}

/** The rows on display: every root and, under each expanded unit, its children. */
export function visibleAdministrativeUnitRows(
  forest: AdministrativeUnitForest,
  expandedCodes: ReadonlySet<string>,
): AdministrativeUnitTreeRow[] {
  const rows: AdministrativeUnitTreeRow[] = [];
  const shown = new Set<string>();
  const visit = (unit: AdministrativeUnit, depth: number): void => {
    if (shown.has(unit.code)) return;
    shown.add(unit.code);
    const children = forest.children.get(unit.code) ?? [];
    const expanded = children.length > 0 && expandedCodes.has(unit.code);
    rows.push({ unit, depth, hasChildren: children.length > 0, expanded });
    if (expanded) children.forEach((child) => visit(child, depth + 1));
  };
  forest.roots.forEach((root) => visit(root, 0));
  return rows;
}

/** The roots that have children start expanded, so the first level under them is in sight. */
export function defaultExpandedAdministrativeUnits(forest: AdministrativeUnitForest): Set<string> {
  return new Set(
    forest.roots.filter((root) => forest.children.has(root.code)).map((root) => root.code),
  );
}

/** Every unit that has children starts expanded: after a search, the matches are in sight. */
export function allExpandedAdministrativeUnits(forest: AdministrativeUnitForest): Set<string> {
  return new Set(forest.children.keys());
}

/**
 * The units of a nested tree (`GET adm-unit/tree`) in reading order, each one before the units
 * below it and siblings as the server sorted them, so {@link buildAdministrativeUnitForest} rebuilds
 * the same tree. The units lose their `children`.
 */
export function flattenAdministrativeUnitTree(
  roots: readonly AdministrativeUnitTreeNode[],
): AdministrativeUnit[] {
  const units: AdministrativeUnit[] = [];
  const visit = ({ children, ...unit }: AdministrativeUnitTreeNode): void => {
    units.push(unit);
    (children ?? []).forEach(visit);
  };
  roots.forEach(visit);
  return units;
}
