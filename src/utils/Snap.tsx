import { Map, List, Record } from 'immutable';
import * as Geometry from './Geometry';

export const SNAP_POINT = 'SNAP_POINT';
export const SNAP_LINE = 'SNAP_LINE';
export const SNAP_SEGMENT = 'SNAP_SEGMENT';
export const SNAP_GRID = 'SNAP_GRID';
export const SNAP_GUIDE = 'SNAP_GUIDE';

export const SNAP_MASK = Map({
  [SNAP_POINT]: true,
  [SNAP_LINE]: true,
  [SNAP_SEGMENT]: true,
  [SNAP_GRID]: false,
  [SNAP_GUIDE]: true
});

interface PointSnapProps {
  type: 'point';
  x: number;
  y: number;
  radius: number;
  priority: number;
  related: List<any>;  // You can specify more specific type instead of 'any'
}

export class PointSnap extends Record<PointSnapProps>({
  type: 'point',
  x: -1,
  y: -1,
  radius: 1,
  priority: 1,
  related: List()
}) {
  nearestPoint(x: number, y: number) {
    return {
      x: this.x,
      y: this.y,
      distance: Geometry.pointsDistance(this.x, this.y, x, y)
    };
  }

  isNear(x: number, y: number, distance: number) {
    return Math.abs(this.x - x) < distance && Math.abs(this.y - y) < distance;
  }
}

interface LineSnapProps {
  type: 'line';
  a: number;
  b: number;
  c: number;
  radius: number;
  priority: number;
  related: List<any>; // You can specify more specific type instead of 'any'
}

export class LineSnap extends Record<LineSnapProps>({
  type: 'line',
  a: -1,
  b: -1,
  c: -1,
  radius: 1,
  priority: 1,
  related: List()
}) {
  nearestPoint(x: number, y: number) {
    return {
      ...Geometry.closestPointFromLine(this.a, this.b, this.c, x, y),
      distance: Geometry.distancePointFromLine(this.a, this.b, this.c, x, y)
    };
  }

  isNear() {
    return true;
  }
}

interface LineSegmentSnapProps {
  type: 'line-segment';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  radius: number;
  priority: number;
  related: List<any>; // You can specify more specific type instead of 'any'
}

export class LineSegmentSnap extends Record<LineSegmentSnapProps>({
  type: 'line-segment',
  x1: -1,
  y1: -1,
  x2: -1,
  y2: -1,
  radius: 1,
  priority: 1,
  related: List()
}) {
  nearestPoint(x: number, y: number) {
    return {
      ...Geometry.closestPointFromLineSegment(this.x1, this.y1, this.x2, this.y2, x, y),
      distance: Geometry.distancePointFromLineSegment(this.x1, this.y1, this.x2, this.y2, x, y)
    };
  }

  isNear() {
    return true;
  }
}

interface GridSnapProps {
  type: 'grid';
  x: number;
  y: number;
  radius: number;
  priority: number;
  related: List<any>; // You can specify more specific type instead of 'any'
}

export class GridSnap extends Record<GridSnapProps>({
  type: 'grid',
  x: -1,
  y: -1,
  radius: 1,
  priority: 1,
  related: List()
}) {
  nearestPoint(x: number, y: number) {
    return {
      x: this.x,
      y: this.y,
      distance: Geometry.pointsDistance(this.x, this.y, x, y)
    };
  }

  isNear(x: number, y: number, distance: number) {
    return Math.abs(this.x - x) < distance && Math.abs(this.y - y) < distance;
  }
}

export function nearestSnap(snapElements: List<PointSnap | LineSnap | LineSegmentSnap | GridSnap>, x: number, y: number, snapMask: Map<string, boolean>) {
  const filter = {
    'point': snapMask.get(SNAP_POINT),
    'line': snapMask.get(SNAP_LINE),
    'line-segment': snapMask.get(SNAP_SEGMENT),
    'grid': snapMask.get(SNAP_GRID)
  };

  return snapElements
    .valueSeq()
    .filter(el => filter[el.type] && el.isNear(x, y, el.radius))
    .map(snap => ({ snap, point: snap.nearestPoint(x, y) }))
    .filter(({ snap, point }) => point.distance < snap.radius)
    .min(
      (
        { snap: { priority: p1 }, point: { distance: d1 } },
        { snap: { priority: p2 }, point: { distance: d2 } }
      ) => p1 === p2 ? (d1 < d2 ? -1 : 1) : (p1 > p2 ? -1 : 1)
    );
}

export function addPointSnap(snapElements: List<PointSnap>, x: number, y: number, radius: number, priority: number, related: any) {
  related = List([related]);
  return snapElements.push(new PointSnap({ x, y, radius, priority, related }));
}

export function addLineSnap(snapElements: List<LineSnap>, a: number, b: number, c: number, radius: number, priority: number, related: any) {
  related = List([related]);

  return snapElements.withMutations(snapElements => {
    const alreadyPresent = snapElements.some(lineSnap =>
      lineSnap.type === 'line' &&
      a === lineSnap.a &&
      b === lineSnap.b &&
      c === lineSnap.c
    );

    if (alreadyPresent) return snapElements;

/*     let intersections = snapElements
      .valueSeq()
      .filter(snap => snap.type === 'line')
      .map(snap => Geometry.twoLinesIntersection(snap.a, snap.b, snap.c, a, b, c))
      .filter(intersection => intersection !== undefined)
      .forEach(({ x, y }) => addPointSnap(snapElements, x, y, 20, 40, related)); // TODO
 */
    snapElements.push(new LineSnap({ a, b, c, radius, priority, related }));
  });
}

export function addLineSegmentSnap(snapElements: List<LineSegmentSnap>, x1: number, y1: number, x2: number, y2: number, radius: number, priority: number, related: any) {
  related = List([related]);
  return snapElements.push(new LineSegmentSnap({ x1, y1, x2, y2, radius, priority, related }));
}

export function addGridSnap(snapElements: List<GridSnap>, x: number, y: number, radius: number, priority: number, related: any) {
  related = List([related]);
  return snapElements.push(new GridSnap({ x, y, radius, priority, related }));
}
