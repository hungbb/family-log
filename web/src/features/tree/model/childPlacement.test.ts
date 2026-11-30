import { describe, expect, it } from 'vitest';

import {
  type PersonSummary,
  type UnionLink,
  type UnionStatus,
  type UnionType,
} from '@/api/endpoints/persons.ts';

import { SINGLE_PARENT, childPlacement, defaultChildUnion } from './childPlacement';

function partner(id: string, canEdit = true): PersonSummary {
  return {
    id,
    clanId: 'clan',
    fullName: id,
    gender: 'FEMALE',
    lifeStatus: 'ALIVE',
    foundingAncestor: false,
    canEdit,
  };
}

function union(
  id: string,
  unionType: UnionType,
  status: UnionStatus = 'ACTIVE',
  canEdit = true,
): UnionLink {
  return {
    union: { id, partnerAId: 'father', partnerBId: `wife-${id}`, unionType, status },
    partner: partner(`wife-${id}`, canEdit),
  };
}

describe('defaultChildUnion', () => {
  it('picks the live principal marriage, wherever it sits in the list', () => {
    expect(defaultChildUnion([union('second', 'SECONDARY'), union('first', 'PRIMARY')])).toBe(
      'first',
    );
  });

  it('counts a principal marriage of unrecorded status as live', () => {
    expect(defaultChildUnion([union('first', 'PRIMARY', 'UNKNOWN')])).toBe('first');
  });

  it('falls back to one parent when there is no union at all', () => {
    expect(defaultChildUnion([])).toBe(SINGLE_PARENT);
  });

  it('does not assume a secondary or later marriage', () => {
    expect(defaultChildUnion([union('second', 'SECONDARY'), union('later', 'SEQUENTIAL')])).toBe(
      SINGLE_PARENT,
    );
  });

  it('does not assume a principal marriage that has ended or been widowed', () => {
    expect(
      defaultChildUnion([
        union('ended', 'PRIMARY', 'ENDED'),
        union('widowed', 'PRIMARY', 'WIDOWED'),
      ]),
    ).toBe(SINGLE_PARENT);
  });

  it('does not assume a marriage whose partner the caller cannot edit', () => {
    // The server needs edit rights on both parents for a child of a union, and would refuse it.
    expect(defaultChildUnion([union('first', 'PRIMARY', 'ACTIVE', false)])).toBe(SINGLE_PARENT);
  });
});

describe('childPlacement', () => {
  it('places the child under the chosen union, which gives it both parents', () => {
    expect(childPlacement('father', 'first')).toEqual({ type: 'CHILD_OF_UNION', unionId: 'first' });
  });

  it('places the child under another union when the default is overridden', () => {
    expect(childPlacement('father', 'second')).toEqual({
      type: 'CHILD_OF_UNION',
      unionId: 'second',
    });
  });

  it('hangs the child from the one parent when "single parent" is chosen', () => {
    expect(childPlacement('father', SINGLE_PARENT)).toEqual({
      type: 'CHILD_OF_PARENT',
      personId: 'father',
    });
  });

  it('hangs the child from the one parent when no union was offered', () => {
    expect(childPlacement('father', undefined)).toEqual({
      type: 'CHILD_OF_PARENT',
      personId: 'father',
    });
  });
});
