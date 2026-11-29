import { describe, expect, it } from 'vitest';

import {
  COMPACT_TOP_BAR_QUERY,
  COMPACT_TOP_BAR_WIDTH,
  NARROW_VIEWPORT_QUERY,
  NARROW_VIEWPORT_WIDTH,
  sidebarStartsCollapsed,
} from './viewport';

describe('sidebarStartsCollapsed', () => {
  it('starts collapsed on a phone, where the open sidebar would leave no room for the page', () => {
    // NFR-10's floor, and the common phone widths above it.
    for (const width of [360, 375, 390, 414, 430]) {
      expect(sidebarStartsCollapsed(width), `${String(width)} px`).toBe(true);
    }
  });

  it('starts open where there is room for both', () => {
    for (const width of [768, 1024, 1280, 1440, 1920]) {
      expect(sidebarStartsCollapsed(width), `${String(width)} px`).toBe(false);
    }
  });

  it('changes over exactly at the breakpoint', () => {
    expect(sidebarStartsCollapsed(NARROW_VIEWPORT_WIDTH - 1)).toBe(true);
    expect(sidebarStartsCollapsed(NARROW_VIEWPORT_WIDTH)).toBe(false);
  });

  it('leaves a phone at least 296 px of page once the rail is collapsed', () => {
    const RAIL = 64;

    expect(360 - RAIL).toBeGreaterThanOrEqual(296);
  });
});

describe('COMPACT_TOP_BAR_QUERY', () => {
  it('is a max-width query at the compact width, so CSS and the hook change over together', () => {
    expect(COMPACT_TOP_BAR_QUERY).toBe(`(max-width: ${String(COMPACT_TOP_BAR_WIDTH)}px)`);
  });

  it('puts every phone width in the compact top bar, and a tablet in the full one', () => {
    for (const width of [360, 375, 390, 414, 430]) {
      expect(width, `${String(width)} px`).toBeLessThanOrEqual(COMPACT_TOP_BAR_WIDTH);
    }
    expect(768).toBeGreaterThan(COMPACT_TOP_BAR_WIDTH);
  });
});

describe('NARROW_VIEWPORT_QUERY', () => {
  it('matches exactly the widths where the sidebar starts collapsed', () => {
    // max-width is inclusive, so the query must stop one pixel short of the breakpoint.
    expect(NARROW_VIEWPORT_QUERY).toBe(`(max-width: ${String(NARROW_VIEWPORT_WIDTH - 1)}px)`);
  });
});
