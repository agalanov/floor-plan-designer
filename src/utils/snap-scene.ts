import {
  SNAP_POINT,
  SNAP_LINE,
  SNAP_SEGMENT,
  SNAP_GRID,
  SNAP_GUIDE,
  addPointSnap,
  addLineSnap,
  addLineSegmentSnap,
  addGridSnap,
  PointSnap,
  LineSnap,
  LineSegmentSnap,
  GridSnap
} from './snap';
import { GeometryUtils } from './Export';
import { Map, List } from 'immutable';

type SnapElement = PointSnap | LineSnap | LineSegmentSnap | GridSnap;

interface SceneVertex {
  id: string;
  x: number;
  y: number;
}

interface SceneLine {
  id: string;
  vertices: [string, string];
}

interface SceneLayer {
  lines: List<SceneLine>;
  vertices: Map<string, SceneVertex>;
}

interface Scene {
  width: number;
  height: number;
  layers: List<SceneLayer>;
  getIn(path: string[]): Map<string, number>;
}

export function sceneSnapElements(
  scene: Scene,
  snapElements: List<SnapElement> = List(),
  snapMask: Map<string, boolean> = Map()
): List<SnapElement> {
  const { width, height } = scene;

  let a: number, b: number, c: number;
  return snapElements.withMutations(snapElements => {
    scene.layers.forEach(layer => {
      const { lines, vertices } = layer;

      vertices.forEach(({ id: vertexID, x, y }) => {
        if (snapMask.get(SNAP_POINT)) {
          addPointSnap(snapElements as List<PointSnap>, x, y, 10, 10, vertexID);
        }

        if (snapMask.get(SNAP_LINE)) {
          ({ a, b, c } = GeometryUtils.horizontalLine(y));
          addLineSnap(snapElements as List<LineSnap>, a, b, c, 10, 1, vertexID);
          ({ a, b, c } = GeometryUtils.verticalLine(x));
          addLineSnap(snapElements as List<LineSnap>, a, b, c, 10, 1, vertexID);
        }
      });

      if (snapMask.get(SNAP_SEGMENT)) {
        lines.forEach(({ id: lineID, vertices: [v0, v1] }) => {
          const vertex0 = vertices.get(v0);
          const vertex1 = vertices.get(v1);
          if (!vertex0 || !vertex1) return;
          const { x: x1, y: y1 } = vertex0;
          const { x: x2, y: y2 } = vertex1;

          addLineSegmentSnap(snapElements as List<LineSegmentSnap>, x1, y1, x2, y2, 20, 1, lineID);
        });
      }
    });

    if (snapMask.get(SNAP_GRID)) {
      const divider = 5;
      const gridCellSize = 100 / divider;
      const xCycle = width / gridCellSize;
      const yCycle = height / gridCellSize;

      for (let x = 0; x < xCycle; x++) {
        const xMul = x * gridCellSize;

        for (let y = 0; y < yCycle; y++) {
          const yMul = y * gridCellSize;

          const onXCross = !(x % divider);
          const onYCross = !(y % divider);

          addGridSnap(snapElements as List<GridSnap>, xMul, yMul, 10, onXCross && onYCross ? 15 : 10, null);
        }
      }
    }

    if (snapMask.get(SNAP_GUIDE)) {
      const horizontal = scene.getIn(['guides', 'horizontal']);
      const vertical = scene.getIn(['guides', 'vertical']);

      const hValues = horizontal.valueSeq();
      const vValues = vertical.valueSeq();

      hValues.forEach(hVal => {
        vValues.forEach(vVal => {
          addPointSnap(snapElements as List<PointSnap>, vVal as number, hVal as number, 10, 10, null);
        });
      });

      hValues.forEach(hVal => addLineSegmentSnap(snapElements as List<LineSegmentSnap>, 0, hVal as number, width, hVal as number, 20, 1, null));
      vValues.forEach(vVal => addLineSegmentSnap(snapElements as List<LineSegmentSnap>, vVal as number, 0, vVal as number, height, 20, 1, null));
    }
  });
}