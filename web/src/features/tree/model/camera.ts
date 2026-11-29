import { type Orientation, type TreeBounds } from './layout';

/**
 * Camera maths for the canvas that is easier to get right as plain functions: a two-finger pinch,
 * and where a phone's first frame belongs (#74).
 *
 * Pure, like the rest of `model/`: no React, no DOM, no store. The canvas passes in what it knows
 * and applies what comes back.
 */

export interface Point {
  x: number;
  y: number;
}

export interface View {
  scale: number;
  translate: Point;
}

export interface ScaleLimits {
  min: number;
  max: number;
}

/**
 * The view after two fingers move from `from` to `to`.
 *
 * The scale changes by the ratio of the distances between the fingers. The point that was under
 * their midpoint stays under it as it moves, so the tree follows the hand the way a photo does:
 * spreading zooms in about the fingers, and moving both pans. Points are in the frame's screen
 * space, the same space `translate` is in.
 */
export function pinchView(
  view: View,
  from: readonly [Point, Point],
  to: readonly [Point, Point],
  limits: ScaleLimits,
): View {
  const before = distance(from[0], from[1]);
  const after = distance(to[0], to[1]);
  // Two fingers on one spot have no distance to compare; keep the scale and only pan.
  const ratio = before < 1 ? 1 : after / before;
  const scale = Math.min(limits.max, Math.max(limits.min, view.scale * ratio));

  const oldMid = midpoint(from[0], from[1]);
  const newMid = midpoint(to[0], to[1]);
  // The canvas point under the old midpoint, which has to end up under the new one.
  const anchor = {
    x: (oldMid.x - view.translate.x) / view.scale,
    y: (oldMid.y - view.translate.y) / view.scale,
  };
  return {
    scale,
    translate: { x: newMid.x - anchor.x * scale, y: newMid.y - anchor.y * scale },
  };
}

/** The scale at which the whole tree fits the frame, before any zoom limit is applied. */
export function fitScale(
  bounds: TreeBounds,
  frame: { width: number; height: number },
  padding: number,
): number {
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);
  return Math.min((frame.width - padding * 2) / width, (frame.height - padding * 2) / height);
}

/**
 * Below this scale a card's name can't be read: the type is a few pixels tall.
 *
 * Measured on staging. At the 0.08 minimum a 119-person clan was coloured dashes on a phone, and
 * names became readable around 0.4.
 */
export const READABLE_SCALE = 0.5;

/**
 * Where a narrow frame's first view belongs when fitting the whole tree would leave it unreadable.
 *
 * It returns the canvas point to centre on: the founding couple, at {@link READABLE_SCALE}, placed
 * `inset` px in from the edge the generations grow from (the top when they run down, the left when
 * they run across). The reader starts where the family starts, at a size they can read, and pans
 * from there. Returns null when fitting is readable anyway, so the canvas fits as before.
 */
export function readableFirstFrame(
  bounds: TreeBounds,
  root: { x: number; y: number; width: number; height: number },
  frame: { width: number; height: number },
  orientation: Orientation,
  padding: number,
): Point | null {
  if (fitScale(bounds, frame, padding) >= READABLE_SCALE) return null;
  const halfAcross = frame.width / 2 / READABLE_SCALE;
  const halfDown = frame.height / 2 / READABLE_SCALE;
  const inset = padding / READABLE_SCALE;
  return orientation === 'vertical'
    ? { x: root.x + root.width / 2, y: root.y - inset + halfDown }
    : { x: root.x - inset + halfAcross, y: root.y + root.height / 2 };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
