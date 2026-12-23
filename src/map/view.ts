// Zoom and pan of a game's map: a point p of the drawing is seen at
// k * p + (x, y).

export type MapView = { k: number; x: number; y: number };

export const HOME_VIEW: MapView = { k: 1, x: 0, y: 0 };

/** Zoom by a factor while keeping the screen point (px, py) still. */
export function zoomAt(
  view: MapView,
  factor: number,
  px: number,
  py: number,
  [min, max]: readonly [number, number],
): MapView {
  const k = Math.min(max, Math.max(min, view.k * factor));
  const by = k / view.k;
  return { k, x: px - (px - view.x) * by, y: py - (py - view.y) * by };
}

/** The point of the drawing seen at a screen point. */
export const toDrawing = (
  view: MapView,
  [x, y]: readonly [number, number],
): [number, number] => [(x - view.x) / view.k, (y - view.y) / view.k];

/** The view `t` of the way (0 to 1) between two. */
export const between = (a: MapView, b: MapView, t: number): MapView => ({
  k: a.k + (b.k - a.k) * t,
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** Whether all of the frame is inside a picture `margin` wider on each side. */
export function covered(
  view: MapView,
  picture: MapView,
  width: number,
  height: number,
  margin: { x: number; y: number },
): boolean {
  const by = view.k / picture.k;
  const left = view.x - (picture.x + margin.x) * by;
  const top = view.y - (picture.y + margin.y) * by;
  return (
    left <= 0.5 &&
    top <= 0.5 &&
    left + (width + 2 * margin.x) * by >= width - 0.5 &&
    top + (height + 2 * margin.y) * by >= height - 0.5
  );
}
