// Map label placement. The 0.5 county is wider but the map panel is not, so
// site names that sat apart in 0.4 now collide. Each label tries the sides of
// its dot in turn and takes the first spot that is clear and inside the map.

/** Candidate spots in the order they are tried, after the preferred side. */
const SIDES = ['right', 'left', 'above', 'below'];

/** True when two [x, y, w, h] boxes overlap. */
export function overlaps(a, b) {
  return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
}

/**
 * Place a w×h label beside the point (x, y), clear of every box in `taken`
 * and inside `bounds` ([x, y, w, h]). The chosen box is appended to `taken`.
 * If nothing fits, the preferred side is used anyway: a crowded name is
 * better than a missing one.
 * @param {number[][]} taken boxes already on the map
 * @param {number} x point x
 * @param {number} y point y
 * @param {number} w label width
 * @param {number} h label height
 * @param {number} gap distance from the point to the label
 * @param {number[]} bounds the map area
 * @param {'right'|'left'} prefer the side tried first
 * @returns {{x: number, y: number, align: CanvasTextAlign, side: string}} where
 *   to draw with textBaseline 'middle'
 */
export function placeLabel(taken, x, y, w, h, gap, bounds, prefer = 'right') {
  const spot = {
    right: [[x + gap, y - h / 2, w, h], x + gap, y, 'left'],
    left: [[x - gap - w, y - h / 2, w, h], x - gap, y, 'right'],
    above: [[x - w / 2, y - gap - h, w, h], x, y - gap - h / 2, 'center'],
    below: [[x - w / 2, y + gap, w, h], x, y + gap + h / 2, 'center'],
  };
  const order = [prefer, ...SIDES.filter((s) => s !== prefer)];
  const inside = (b) =>
    b[0] >= bounds[0] && b[1] >= bounds[1] && b[0] + b[2] <= bounds[0] + bounds[2] && b[1] + b[3] <= bounds[1] + bounds[3];
  let side = order.find((s) => inside(spot[s][0]) && !taken.some((t) => overlaps(t, spot[s][0]))) || prefer;
  let [box, tx, ty, align] = spot[side];
  taken.push(box);
  return { x: tx, y: ty, align, side };
}
