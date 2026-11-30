import { type Placement, type UnionLink } from '@/api/endpoints/persons.ts';

/** The form's value for "record only this parent": no union, one parentage edge. */
export const SINGLE_PARENT = 'single';

/**
 * Which marriage a new child is born into by default (#80).
 *
 * The person's live principal marriage (chính thất) — the same rule the server applies to I-N3:
 * `PRIMARY`, and `ACTIVE` or `UNKNOWN`. A widowed or ended marriage is not assumed, because a child
 * added years later is more likely a later marriage's. A union whose partner the caller cannot edit
 * is not assumed either: a `CHILD_OF_UNION` placement needs edit rights on both parents, and a
 * default the server would refuse is worse than no default.
 *
 * Returns {@link SINGLE_PARENT} when nothing qualifies, which is today's one-parent behaviour.
 */
export function defaultChildUnion(unions: readonly UnionLink[]): string {
  const primary = unions.find(
    (link) =>
      link.union.unionType === 'PRIMARY' &&
      (link.union.status === 'ACTIVE' || link.union.status === 'UNKNOWN') &&
      link.partner.canEdit,
  );
  return primary?.union.id ?? SINGLE_PARENT;
}

/**
 * The placement for a child of `parentId`, born into `unionId` when one is chosen.
 *
 * A union means both parents: the server writes a `FATHER` and a `MOTHER` edge under it. Without
 * one, the child hangs from `parentId` alone.
 */
export function childPlacement(parentId: string, unionId: string | undefined): Placement {
  if (unionId !== undefined && unionId !== SINGLE_PARENT) {
    return { type: 'CHILD_OF_UNION', unionId };
  }
  return { type: 'CHILD_OF_PARENT', personId: parentId };
}
