import { describe, expect, it } from 'vitest';

import { type PartialDate, type PersonSummary } from './persons';
import { buildTreeNodes, type Tree } from './tree';

const BORN_1820 = { precision: 'YEAR', year: 1820 } as PartialDate;

function person(id: string, fields: Partial<PersonSummary> = {}): PersonSummary {
  return {
    id,
    clanId: 'clan',
    fullName: id,
    gender: 'MALE',
    lifeStatus: 'DECEASED',
    foundingAncestor: false,
    canEdit: false,
    ...fields,
  };
}

/**
 * The staging family's head, shaped as it broke (#74): the founder and his wife are both
 * parentless, she was born the same year, and her name sorts first.
 */
function founderAndWife(): Tree {
  const founder = person('Nguyễn Văn Thành', {
    foundingAncestor: true,
    generation: 1,
    birth: BORN_1820,
  });
  const wife = person('Hoàng Thị Thu', {
    gender: 'FEMALE',
    generation: 1,
    birth: BORN_1820,
  });
  const son = person('Nguyễn Đức Trưởng', { generation: 2 });
  return {
    clanId: 'clan',
    rootPersonIds: [wife.id, founder.id],
    persons: [wife, founder, son],
    parentages: [
      { id: 'p1', parentPersonId: founder.id, childPersonId: son.id },
      { id: 'p2', parentPersonId: wife.id, childPersonId: son.id },
    ],
    unions: [{ id: 'u1', partnerAId: founder.id, partnerBId: wife.id }],
    branches: [],
    meta: {},
    treeVersion: 1,
  } as unknown as Tree;
}

describe('buildTreeNodes', () => {
  it('heads the list with the founding ancestor, with his wife beside him', () => {
    const roots = buildTreeNodes(founderAndWife());

    expect(roots).toHaveLength(1);
    expect(roots[0]?.person.fullName).toBe('Nguyễn Văn Thành');
    expect(roots[0]?.spouses.map((spouse) => spouse.fullName)).toEqual(['Hoàng Thị Thu']);
    expect(roots[0]?.children.map((child) => child.person.fullName)).toEqual(['Nguyễn Đức Trưởng']);
  });
});
