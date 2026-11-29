/**
 * How the shell responds to the width it is given.
 *
 * Not the responsive pass — Phase 8 (R8.5) owns making every page work down to 360 px. This is the
 * one decision without which a phone cannot use the application at all: whether the 240 px sidebar
 * starts open. On a 390 px screen it left 150 px for everything else; every page behind it was
 * unreadable, and the only fix was a toggle that somebody had to find first.
 */

/** Below this the sidebar starts as its 64 px icon rail. AntD's `md` breakpoint. */
export const NARROW_VIEWPORT_WIDTH = 768;

/**
 * Below {@link NARROW_VIEWPORT_WIDTH}, as a media query. Here the open sidebar slides over the page
 * instead of pushing it aside: 240 px beside a 375 px screen left the page 135 px.
 */
export const NARROW_VIEWPORT_QUERY = `(max-width: ${String(NARROW_VIEWPORT_WIDTH - 1)}px)`;

/** Whether the sidebar should start collapsed for a viewport this wide. */
export function sidebarStartsCollapsed(viewportWidth: number): boolean {
  return viewportWidth < NARROW_VIEWPORT_WIDTH;
}

/**
 * At or below this width the top bar drops to its compact form: the language switch moves into the
 * account menu and the account button is the avatar alone.
 *
 * Measured, not picked. On a 375 px phone the top bar gets 311 px beside the icon rail; the toggle,
 * bell and avatar take about 110 px of that, the language switch alone wants 150, and the clan name
 * needs whatever is left. With the switch inline the bar was 649 px wide and pushed the account
 * menu — the only way to sign out — off the screen. 640 px is also where the name beside the avatar
 * already hides, so the two compact rules change over together.
 */
export const COMPACT_TOP_BAR_WIDTH = 640;

/** The media query for {@link COMPACT_TOP_BAR_WIDTH}, shared by the CSS and the hook that reads it. */
export const COMPACT_TOP_BAR_QUERY = `(max-width: ${String(COMPACT_TOP_BAR_WIDTH)}px)`;
