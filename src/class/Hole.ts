import { Map, List, fromJS, Map as ImmutableMap } from 'immutable';
import { Layer, Group } from './Export';
import { IDBroker, NameGenerator } from '../utils/Export';
import { nearestSnap, addLineSegmentSnap } from '../utils/snap';
import { MODE_IDLE, MODE_DRAWING_HOLE, MODE_DRAGGING_HOLE } from '../types/Constants';
import { GeometryUtils } from '../utils/Export';
import { State, Group as GroupModel } from '../models';

interface HoleProperties {
  [key: string]: any;
}

interface Hole {
  id: string;
  name: string;
  type: string;
  offset: number;
  line: string;
  properties: HoleProperties;
}

class HoleManager {
  static create(state: State, layerID: string, type: string, lineID: string, offset: number, properties?: HoleProperties) {
    const holeID = IDBroker.acquireID();

    const hole: Hole = {
      id: holeID,
      name: NameGenerator.generateName('holes', (state as any).catalog.getIn(['elements', type, 'info', 'title'])),
      type,
      offset,
      line: lineID,
      properties: properties || {},
    };

    state = state.setIn(['scene', 'layers', layerID, 'holes', holeID], hole);
    state = state.updateIn(['scene', 'layers', layerID, 'lines', lineID, 'holes'], (holes: any) => (holes as List<string>).push(holeID));

    return { updatedState: state, hole };
  }

  static select(state: State, layerID: string, holeID: string) {
    state = Layer.select(state, layerID).updatedState;
    state = Layer.selectElement(state, layerID, 'holes', holeID).updatedState;

    return { updatedState: state };
  }

  static remove(state: State, layerID: string, holeID: string) {
    const s: any = state;
    const hole = s.getIn(['scene', 'layers', layerID, 'holes', holeID]) as Hole;
    state = this.unselect(state, layerID, holeID).updatedState;
    state = Layer.removeElement(state, layerID, 'holes', holeID).updatedState;

    state = state.updateIn(['scene', 'layers', layerID, 'lines', hole.line, 'holes'], (holes: any) => {
      const index = (holes as List<string>).findIndex((ID: string) => holeID === ID);
      return index !== -1 ? (holes as List<string>).remove(index) : holes;
    });

    const groups = s.getIn(['scene', 'groups']) as Map<string, GroupModel>;
    if (groups) {
      groups.forEach((group: any) => {
        state = Group.removeElement(state, group.id, layerID, 'holes', holeID).updatedState; 
      });
    }
    return { updatedState: state };
  }

  static unselect(state: State, layerID: string, holeID: string) {
    state = Layer.unselect(state, layerID, 'holes', holeID).updatedState;

    return { updatedState: state };
  }

  static selectToolDrawingHole(state: State, sceneComponentType: string) {
    const s: any = state;
    const snapElements = List().withMutations((mutableList: any) => {
      const { lines, vertices } = s.getIn(['scene', 'layers', s.scene.selectedLayer]);
      lines.forEach((line: any) => {
        const { x: x1, y: y1 } = vertices.get(line.vertices.get(0));
        const { x: x2, y: y2 } = vertices.get(line.vertices.get(1));

        addLineSegmentSnap(mutableList, x1, y1, x2, y2, 20, 1, line.id);
      });
    });

    state = state.merge({
      mode: MODE_DRAWING_HOLE,
      snapElements: snapElements as any,
      drawingSupport: ImmutableMap({
        type: sceneComponentType,
      })
    });

    return { updatedState: state };
  }

  static updateDrawingHole(state: State, layerID: string, x: number, y: number) {
    const s: any = state;
    const catalog = s.catalog;
    
    // Calculate snap and overwrite coords if needed
    const snap = nearestSnap(s.snapElements, x, y, s.snapMask.merge({ SNAP_SEGMENT: true }));
    if (snap) {
      ({ x, y } = snap.point);
    }

    const selectedHole = s.getIn(['scene', 'layers', layerID, 'selected', 'holes']).first() as string;

    if (snap) {
      const lineID = snap.snap.related.get(0);
      const vertices = s.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices']);
      const { x: x1, y: y1 } = s.getIn(['scene', 'layers', layerID, 'vertices', vertices.get(0)]);
      const { x: x2, y: y2 } = s.getIn(['scene', 'layers', layerID, 'vertices', vertices.get(1)]);

      // Calculate min and max vertices on this line segment
      const minVertex = GeometryUtils.minVertex({ x: x1, y: y1 } as any, { x: x2, y: y2 } as any);
      const maxVertex = GeometryUtils.maxVertex({ x: x1, y: y1 } as any, { x: x2, y: y2 } as any);
      const width = catalog.factoryElement(s.drawingSupport.get('type')).properties.getIn(['width', 'length']);

      // Calculate min and max possible coordinates for the hole on the line
      const lineLength = GeometryUtils.pointsDistance(x1, y1, x2, y2);
      const alpha = GeometryUtils.absAngleBetweenTwoPoints(x1, y1, x2, y2);

      const cosAlpha = GeometryUtils.cosWithThreshold(alpha, 0.0000001);
      const sinAlpha = GeometryUtils.sinWithThreshold(alpha, 0.0000001);

      const minLeftVertexHole = {
        x: minVertex.x + (width / 2) * cosAlpha,
        y: minVertex.y + (width / 2) * sinAlpha
      };

      const maxRightVertexHole = {
        x: minVertex.x + lineLength * cosAlpha - (width / 2) * cosAlpha,
        y: minVertex.y + lineLength * sinAlpha - (width / 2) * sinAlpha
      };

      let offset: number;
      if (x < minLeftVertexHole.x) {
        offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, minLeftVertexHole.x, minLeftVertexHole.y);
      } else if (x > maxRightVertexHole.x) {
        offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, maxRightVertexHole.x, maxRightVertexHole.y);
      } else {
        if (x === minLeftVertexHole.x && x === maxRightVertexHole.x) {
          if (y < minLeftVertexHole.y) {
            offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, minLeftVertexHole.x, minLeftVertexHole.y);
            offset = minVertex.x === x1 && minVertex.y === y1 ? offset : 1 - offset;
          } else if (y > maxRightVertexHole.y) {
            offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, maxRightVertexHole.x, maxRightVertexHole.y);
            offset = minVertex.x === x1 && minVertex.y === y1 ? offset : 1 - offset;
          } else {
            offset = GeometryUtils.pointPositionOnLineSegment(x1, y1, x2, y2, x, y);
          }
        } else {
          offset = GeometryUtils.pointPositionOnLineSegment(x1, y1, x2, y2, x, y);
        }
      }

      // If hole exists, update
      if (selectedHole && snap) {
        state = state.mergeIn(['scene', 'layers', layerID, 'holes', selectedHole], { offset, line: lineID });

        // Remove from the old line if present
        const index = s.getIn(['scene', 'layers', layerID, 'lines']).findEntry((line: any) => {
          return line.id !== lineID && line.get('holes').contains(selectedHole);
        });

        if (index) {
          const removed = index[1].get('holes').filter((hl: string) => hl !== selectedHole);
          state = state.setIn(['scene', 'layers', layerID, 'lines', index[0], 'holes'], removed);
        }

        // Add to line
        const lineHoles = s.getIn(['scene', 'layers', layerID, 'lines', lineID, 'holes']);
        if (!lineHoles.contains(selectedHole)) {
          state = state.setIn(['scene', 'layers', layerID, 'lines', lineID, 'holes'], lineHoles.push(selectedHole));
        }
      } else if (!selectedHole && snap) {
        // If hole does not exist, create it
        const { updatedState: stateH, hole } = this.create(state, layerID, s.drawingSupport.get('type'), lineID, offset);
        state = HoleManager.select(stateH, layerID, hole.id).updatedState;
      }
    }

    // Handle case if the snap is lost while trying to drop the hole
    return { updatedState: state };
  }

  static endDrawingHole(state: State, layerID: string, x: number, y: number) {
    state = this.updateDrawingHole(state, layerID, x, y).updatedState;
    state = Layer.unselectAll(state, layerID).updatedState;

    return { updatedState: state };
  }

  static beginDraggingHole(state: State, layerID: string, holeID: string, x: number, y: number) {
    const s: any = state;
    const layer = s.getIn(['scene', 'layers', layerID]);
    const hole = layer.getIn(['holes', holeID]) as Hole;
    const line = layer.getIn(['lines', hole.line]);
    const v0 = layer.getIn(['vertices', line.vertices.get(0)]);
    const v1 = layer.getIn(['vertices', line.vertices.get(1)]);

    const snapElements = addLineSegmentSnap(List(), v0.x, v0.y, v1.x, v1.y, 9999999, 1, null);

    state = state.merge({
      mode: MODE_DRAGGING_HOLE,
      snapElements: snapElements as any,
      draggingSupport: ImmutableMap({
        layerID,
        holeID,
        startPointX: x,
        startPointY: y,
      })
    });

    return { updatedState: state };
  }

  static updateDraggingHole(state: State, x: number, y: number) {
    const s: any = state;
    const snap = nearestSnap(s.snapElements, x, y, s.snapMask.merge({ SNAP_SEGMENT: true }));
    if (!snap) return { updatedState: state };

    const { draggingSupport } = s;
    const layerID = draggingSupport.get('layerID');
    const holeID = draggingSupport.get('holeID');

    const layer = s.getIn(['scene', 'layers', layerID]);
    const hole = layer.getIn(['holes', holeID]) as Hole;
    const line = layer.getIn(['lines', hole.line]);
    
    const v0 = layer.getIn(['vertices', line.vertices.get(0)]);
    const v1 = layer.getIn(['vertices', line.vertices.get(1)]);

    ({ x, y } = snap.point);

    // Calculate min and max vertices on this line segment
    const minVertex = GeometryUtils.minVertex(v0, v1);
    const maxVertex = GeometryUtils.maxVertex(v0, v1);

    const width = hole.properties.get('width').get('length');
    const lineLength = GeometryUtils.pointsDistance(v0.x, v0.y, v1.x, v1.y);
    const alpha = Math.atan2(Math.abs(v1.y - v0.y), Math.abs(v1.x - v0.x));

    const cosWithThreshold = (alpha: number) => {
      const cos = Math.cos(alpha);
      return cos < 0.0000001 ? 0 : cos;
    };

    const sinWithThreshold = (alpha: number) => {
      const sin = Math.sin(alpha);
      return sin < 0.0000001 ? 0 : sin;
    };

    const cosAlpha = cosWithThreshold(alpha);
    const sinAlpha = sinWithThreshold(alpha);

    const minLeftVertexHole = {
      x: minVertex.x + (width / 2) * cosAlpha,
      y: minVertex.y + (width / 2) * sinAlpha,
    };

    const maxRightVertexHole = {
      x: minVertex.x + lineLength * cosAlpha - (width / 2) * cosAlpha,
      y: minVertex.y + lineLength * sinAlpha - (width / 2) * sinAlpha,
    };

    let offset: number;

    if (x < minLeftVertexHole.x) {
      offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, minLeftVertexHole.x, minLeftVertexHole.y);
    } else if (x > maxRightVertexHole.x) {
      offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, maxRightVertexHole.x, maxRightVertexHole.y);
    } else if (x === minLeftVertexHole.x && x === maxRightVertexHole.x) {
      if (y < minLeftVertexHole.y) {
        offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, minLeftVertexHole.x, minLeftVertexHole.y);
        offset = minVertex === v0 ? offset : 1 - offset;
      } else if (y > maxRightVertexHole.y) {
        offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, maxRightVertexHole.x, maxRightVertexHole.y);
        offset = minVertex === v0 ? offset : 1 - offset;
      } else {
        offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, x, y);
        offset = minVertex === v0 ? offset : 1 - offset;
      }
    } else {
      offset = GeometryUtils.pointPositionOnLineSegment(minVertex.x, minVertex.y, maxVertex.x, maxVertex.y, x, y);
    }

    state = state.setIn(['scene', 'layers', layerID, 'holes', holeID, 'offset'], offset);

    return { updatedState: state };
  }

  static endDraggingHole(state: State, x: number, y: number) {
    state = this.updateDraggingHole(state, x, y).updatedState;
    state = state.merge({ mode: MODE_IDLE });

    return { updatedState: state };
  }

  static setProperties(state: State, layerID: string, holeID: string, properties: HoleProperties) {
    state = state.setIn(['scene', 'layers', layerID, 'holes', holeID, 'properties'], properties);

    return { updatedState: state };
  }

  static setJsProperties(state: State, layerID: string, holeID: string, properties: object) {
    return this.setProperties(state, layerID, holeID, fromJS(properties));
  }

  static updateProperties(state: State, layerID: string, holeID: string, properties: Map<string, any>) {
    properties.forEach((v, k) => {
      if (state.hasIn(['scene', 'layers', layerID, 'holes', holeID, 'properties', k])) {
        state = state.mergeIn(['scene', 'layers', layerID, 'holes', holeID, 'properties', k], v);
      }
    });

    return { updatedState: state };
  }

  static updateJsProperties(state: State, layerID: string, holeID: string, properties: object) {
    return this.updateProperties(state, layerID, holeID, fromJS(properties));
  }

  static setAttributes(state: State, layerID: string, holeID: string, holesAttributes: ImmutableMap<any, any>) {

    const hAttr = holesAttributes.toJS();
    const { offsetA, offsetB, offset } = hAttr;

    delete hAttr['offsetA'];
    delete hAttr['offsetB'];
    delete hAttr['offset'];

    const misc = ImmutableMap({ _unitA: offsetA._unit, _unitB: offsetB._unit });

    state = state
      .mergeIn(['scene', 'layers', layerID, 'holes', holeID], fromJS(hAttr))
      .mergeDeepIn(['scene', 'layers', layerID, 'holes', holeID], ImmutableMap({ offset, misc }));

    return { updatedState: state };
  }
}

export default HoleManager
