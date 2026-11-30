import { describe, expect, it } from 'vitest';

import { type PersonSummary } from '@/api/endpoints/persons.ts';

import { type CoupleNode } from './buildGraph';
import { collapsedBeyond, levelCount } from './depth';
import { layoutTree, type TreeLayout } from './layout';

function node(
  key: string,
  children: CoupleNode[] = [],
  viaFamilyKey = 'parent-family',
): CoupleNode {
  return {
    key,
    anchor: { id: key, fullName: key, generation: 1 } as PersonSummary,
    families:
      children.length === 0 ? [] : [{ key: `${key}-family`, childIds: children.map((c) => c.key) }],
    children: children.map((child) => ({ ...child, viaFamilyKey: `${key}-family` })),
    viaFamilyKey,
  };
}

/** A founder with a big family: two sons with children of their own, and nine childless ones. */
function bigFamily(): CoupleNode[] {
  const grandchildren = (prefix: string) => [node(`${prefix}-a`), node(`${prefix}-b`)];
  const sons = [
    node('son-1', grandchildren('son-1')),
    ...Array.from({ length: 9 }, (_, index) => node(`leaf-${String(index)}`)),
    node('son-2', grandchildren('son-2')),
  ];
  const { viaFamilyKey: _root, ...founder } = node('founder', sons);
  return [founder];
}

function overlaps(layout: TreeLayout): number {
  const cards = layout.slots.flatMap((slot) => slot.cards);
  let count = 0;
  for (let i = 0; i < cards.length; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const a = cards[i];
      const b = cards[j];
      if (a === undefined || b === undefined) continue;
      if (
        a.x < b.x + b.width &&
        b.x < a.x + a.width &&
        a.y < b.y + b.height &&
        b.y < a.y + a.height
      ) {
        count += 1;
      }
    }
  }
  return count;
}

describe('layoutTree stacking', () => {
  for (const orientation of ['vertical', 'horizontal'] as const) {
    it(`stacks a large family's childless children (${orientation})`, () => {
      const roots = bigFamily();
      const row = layoutTree(roots, { orientation, collapsed: new Set(), stacking: false });
      const stacked = layoutTree(roots, { orientation, collapsed: new Set() });

      const along = (layout: TreeLayout) =>
        orientation === 'vertical'
          ? layout.bounds.maxX - layout.bounds.minX
          : layout.bounds.maxY - layout.bounds.minY;

      expect(stacked.stacks).toHaveLength(1);
      expect(along(stacked)).toBeLessThan(along(row) * 0.75);
      expect(overlaps(stacked)).toBe(0);
      // Everybody is still drawn, and every child still has its connector.
      expect(stacked.slots).toHaveLength(row.slots.length);
      expect(stacked.edges).toHaveLength(row.edges.length);
    });
  }

  it('keeps no other card inside a stack', () => {
    const layout = layoutTree(bigFamily(), { orientation: 'vertical', collapsed: new Set() });
    const panel = layout.stacks[0];
    if (panel === undefined) throw new Error('expected a stack');
    const intruders = layout.slots
      .filter((slot) => !slot.key.startsWith('leaf-'))
      .filter(
        (slot) =>
          slot.x < panel.x + panel.width &&
          panel.x < slot.x + slot.width &&
          slot.y < panel.y + panel.height &&
          panel.y < slot.y + slot.height,
      );
    expect(intruders).toEqual([]);
  });

  it('leaves a small family in its row', () => {
    const { viaFamilyKey: _root, ...founder } = node('founder', [node('a'), node('b'), node('c')]);
    expect(layoutTree([founder], { orientation: 'vertical', collapsed: new Set() }).stacks).toEqual(
      [],
    );
  });
});

describe('generation depth', () => {
  it('counts levels and collapses exactly below the limit', () => {
    const roots = bigFamily();

    expect(levelCount(roots)).toBe(3);
    expect(collapsedBeyond(roots, 1)).toEqual(new Set(['founder']));
    expect(collapsedBeyond(roots, 2)).toEqual(new Set(['son-1', 'son-2']));
  });
});

/** A couple with `count` children, so the family's connectors hang from a marriage bar. */
function couple(count: number): CoupleNode[] {
  const children = Array.from({ length: count }, (_, index) =>
    node(`child-${String(index)}`, [], 'founder-family'),
  );
  return [
    {
      key: 'founder',
      anchor: { id: 'founder', fullName: 'founder', generation: 1 } as PersonSummary,
      families: [
        {
          key: 'founder-family',
          spouse: { id: 'wife', fullName: 'wife', generation: 1 } as PersonSummary,
          childIds: children.map((child) => child.key),
        },
      ],
      children,
    },
  ];
}

/** Every point an edge's path visits, in order. */
function pathPoints(path: string): { x: number; y: number }[] {
  const tokens = path.trim().split(/\s+/);
  const points: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  for (let index = 0; index < tokens.length;) {
    const command = tokens[index];
    index += 1;
    if (command === 'M' || command === 'L') {
      x = Number(tokens[index]);
      y = Number(tokens[index + 1]);
      index += 2;
    } else if (command === 'H') {
      x = Number(tokens[index]);
      index += 1;
    } else if (command === 'V') {
      y = Number(tokens[index]);
      index += 1;
    } else {
      throw new Error(`unexpected path command ${String(command)}`);
    }
    points.push({ x, y });
  }
  return points;
}

function onSegment(
  point: { x: number; y: number },
  bar: { x1: number; y1: number; x2: number; y2: number },
): boolean {
  const within = (value: number, a: number, b: number) =>
    value >= Math.min(a, b) && value <= Math.max(a, b);
  const cross = (bar.x2 - bar.x1) * (point.y - bar.y1) - (bar.y2 - bar.y1) * (point.x - bar.x1);
  return cross === 0 && within(point.x, bar.x1, bar.x2) && within(point.y, bar.y1, bar.y2);
}

describe('connectors (#81)', () => {
  for (const orientation of ['vertical', 'horizontal'] as const) {
    for (const [label, count] of [
      ['in a row', 3],
      ['in a stack', 9],
    ] as const) {
      it(`start on the marriage bar and end on the child's card, ${label} (${orientation})`, () => {
        const layout = layoutTree(couple(count), { orientation, collapsed: new Set() });
        const bar = layout.unions[0];
        if (bar === undefined) throw new Error('expected a marriage bar');
        expect(layout.stacks).toHaveLength(count >= 9 ? 1 : 0);
        expect(layout.edges).toHaveLength(count);

        const cardOf = new Map(layout.slots.map((slot) => [slot.key, slot.cards[0]]));
        const turns = new Set<number>();
        for (const edge of layout.edges) {
          const points = pathPoints(edge.path);
          const first = points[0];
          const second = points[1];
          const last = points.at(-1);
          const card = cardOf.get(edge.childSlotKey);
          if (!first || !second || !last || !card) throw new Error('malformed edge');

          expect(onSegment(first, bar)).toBe(true);
          turns.add(orientation === 'vertical' ? second.y : second.x);

          // The arrival end sits exactly on the child card's edge, at its middle.
          // A row child is entered from the parents' side, a stacked child from its column's trunk:
          // that is the top edge for a vertical row or a horizontal stack, the left edge otherwise.
          const atTop = (orientation === 'vertical') === count < 9;
          expect(last).toEqual(
            atTop
              ? { x: card.x + card.width / 2, y: card.y }
              : { x: card.x, y: card.y + card.height / 2 },
          );
        }
        // Every connector of the family turns on one line.
        expect(turns.size).toBe(1);
      });
    }

    it(`turns a one-parent line where a couple's line turns (${orientation})`, () => {
      const turnOf = (roots: CoupleNode[]) => {
        const edge = layoutTree(roots, { orientation, collapsed: new Set() }).edges[0];
        const second = edge === undefined ? undefined : pathPoints(edge.path)[1];
        if (second === undefined) throw new Error('expected an edge');
        return orientation === 'vertical' ? second.y : second.x;
      };
      const { viaFamilyKey: _root, ...single } = node('founder', [node('a'), node('b')]);
      expect(turnOf(couple(2))).toBe(turnOf([single]));
    });

    it(`leaves a one-parent line from the parent's card edge (${orientation})`, () => {
      const { viaFamilyKey: _root, ...single } = node('founder', [node('a'), node('b')]);
      const layout = layoutTree([single], { orientation, collapsed: new Set() });
      const parent = layout.slots.find((slot) => slot.key === 'founder')?.cards[0];
      const first = pathPoints(layout.edges[0]?.path ?? '')[0];
      if (!parent || !first) throw new Error('expected an edge');
      expect(first).toEqual(
        orientation === 'vertical'
          ? { x: parent.x + parent.width / 2, y: parent.y + parent.height }
          : { x: parent.x + parent.width, y: parent.y + parent.height / 2 },
      );
    });
  }
});
