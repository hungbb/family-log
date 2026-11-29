import { describe, expect, it } from 'vitest';

import { fitScale, pinchView, READABLE_SCALE, readableFirstFrame, type View } from './camera';

const LIMITS = { min: 0.08, max: 2.5 };

/** Where a canvas point lands on screen under a view. */
function onScreen(view: View, point: { x: number; y: number }) {
  return {
    x: point.x * view.scale + view.translate.x,
    y: point.y * view.scale + view.translate.y,
  };
}

describe('pinchView', () => {
  const view: View = { scale: 0.5, translate: { x: 10, y: 20 } };

  it('zooms by the ratio of the finger spread', () => {
    const next = pinchView(
      view,
      [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      [
        { x: 50, y: 100 },
        { x: 250, y: 100 },
      ],
      LIMITS,
    );

    expect(next.scale).toBeCloseTo(1);
  });

  it('keeps the point under the fingers under the fingers as they move', () => {
    const from = [
      { x: 100, y: 300 },
      { x: 180, y: 340 },
    ] as const;
    const to = [
      { x: 140, y: 250 },
      { x: 300, y: 330 },
    ] as const;
    // The canvas point under the starting midpoint (140, 320).
    const anchor = { x: (140 - 10) / 0.5, y: (320 - 20) / 0.5 };

    const next = pinchView(view, from, to, LIMITS);

    const landed = onScreen(next, anchor);
    expect(landed.x).toBeCloseTo(220);
    expect(landed.y).toBeCloseTo(290);
  });

  it('pans without zooming when both fingers move together', () => {
    const next = pinchView(
      view,
      [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      [
        { x: 130, y: 60 },
        { x: 230, y: 60 },
      ],
      LIMITS,
    );

    expect(next.scale).toBeCloseTo(0.5);
    expect(next.translate).toEqual({ x: 40, y: -20 });
  });

  it('stays inside the zoom limits', () => {
    const spread = pinchView(
      view,
      [
        { x: 100, y: 100 },
        { x: 101, y: 100 },
      ],
      [
        { x: 0, y: 100 },
        { x: 400, y: 100 },
      ],
      LIMITS,
    );

    expect(spread.scale).toBe(LIMITS.max);
  });

  it('does not divide by zero when two touches land on one spot', () => {
    const next = pinchView(
      view,
      [
        { x: 100, y: 100 },
        { x: 100, y: 100 },
      ],
      [
        { x: 120, y: 100 },
        { x: 180, y: 100 },
      ],
      LIMITS,
    );

    expect(next.scale).toBe(0.5);
    expect(Number.isFinite(next.translate.x)).toBe(true);
  });
});

describe('readableFirstFrame', () => {
  /** About the staging clan: 119 people across six generations, drawn top-down. */
  const bounds = { minX: 0, minY: 0, maxX: 9000, maxY: 1100 };
  const founder = { x: 4400, y: 0, width: 360, height: 72 };
  const phone = { width: 270, height: 600 };

  it('starts a phone at a readable size with the founder near the top, not at an unreadable fit', () => {
    expect(fitScale(bounds, phone, 48)).toBeLessThan(READABLE_SCALE);

    const centre = readableFirstFrame(bounds, founder, phone, 'vertical', 48);

    expect(centre).not.toBeNull();
    // Centring on this point at READABLE_SCALE puts the founder's top edge 48 px below the frame's.
    const translateY = phone.height / 2 - (centre?.y ?? 0) * READABLE_SCALE;
    expect(founder.y * READABLE_SCALE + translateY).toBeCloseTo(48);
    expect(centre?.x).toBe(founder.x + founder.width / 2);
  });

  it('leaves a tree that fits readably to the ordinary fit', () => {
    const small = { minX: 0, minY: 0, maxX: 300, maxY: 300 };

    expect(readableFirstFrame(small, founder, { width: 1200, height: 800 }, 'vertical', 48)).toBe(
      null,
    );
  });

  it('starts from the left edge when generations run across', () => {
    const centre = readableFirstFrame(bounds, founder, phone, 'horizontal', 48);
    const translateX = phone.width / 2 - (centre?.x ?? 0) * READABLE_SCALE;

    expect(founder.x * READABLE_SCALE + translateX).toBeCloseTo(48);
    expect(centre?.y).toBe(founder.y + founder.height / 2);
  });
});
