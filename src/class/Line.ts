import { Map, List, fromJS, Map as ImmutableMap } from 'immutable';
import {
  Group,
  Layer,
  Hole,
  Vertex
} from './Export';
import {
  IDBroker,
  NameGenerator,
  GeometryUtils,
  SnapUtils,
  SnapSceneUtils,
} from '../utils/Export';

import {
  MODE_IDLE,
  MODE_WAITING_DRAWING_LINE,
  MODE_DRAWING_LINE,
  MODE_DRAGGING_LINE
} from '../types/Constants';

import { State } from '../models';

interface LineProps {
  id: string;
  name: string;
  vertices: List<string>;
  type: string;
  properties?: any;
}

interface LineInterface {
  updatedState: State;
  line: LineProps;
}

class Line {

  static create(state: State, layerID: string, type: string, x0: number, y0: number, x1: number, y1: number, properties?: any): LineInterface {
    const s: any = state;
    let lineID = IDBroker.acquireID();

    let { updatedState: stateV0, vertex: v0 } = Vertex.add(state, layerID, x0, y0, 'lines', lineID);
    let { updatedState: stateV1, vertex: v1 } = Vertex.add(stateV0, layerID, x1, y1, 'lines', lineID);
    state = stateV1;

    let line = s.catalog.factoryElement(type, {
      id: lineID,
      name: NameGenerator.generateName('lines', s.catalog.getIn(['elements', type, 'info', 'title'])),
      vertices: List([v0.id, v1.id]),
      type
    }, properties);

    state = state.setIn(['scene', 'layers', layerID, 'lines', lineID], line);

    return { updatedState: state, line };
  }

  static select(state: State, layerID: string, lineID: string): { updatedState: State } {
    const s: any = state;
    state = Layer.select(state, layerID).updatedState;

    let line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);

    state = Layer.selectElement(state, layerID, 'lines', lineID).updatedState;
    state = Layer.selectElement(state, layerID, 'vertices', line.vertices.get(0)).updatedState;
    state = Layer.selectElement(state, layerID, 'vertices', line.vertices.get(1)).updatedState;

    return { updatedState: state };
  }

  static remove(state: State, layerID: string, lineID: string): { updatedState: State } {
    const s: any = state;
    let line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);

    if (line) {
      state = this.unselect(state, layerID, lineID).updatedState;
      line.holes.forEach((holeID: string) => state = Hole.remove(state, layerID, holeID).updatedState);
      state = Layer.removeElement(state, layerID, 'lines', lineID).updatedState;

      line.vertices.forEach((vertexID: string) => state = Vertex.remove(state, layerID, vertexID, 'lines', lineID, false).updatedState);

      s.getIn(['scene', 'groups']).forEach((group: any) => state = Group.removeElement(state, group.id, layerID, 'lines', lineID).updatedState);
    }

    return { updatedState: state };
  }

  static unselect(state: State, layerID: string, lineID: string): { updatedState: State } {
    const s: any = state;
    let line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);

    if (line) {
      state = Layer.unselect(state, layerID, 'vertices', line.vertices.get(0)).updatedState;
      state = Layer.unselect(state, layerID, 'vertices', line.vertices.get(1)).updatedState;
      state = Layer.unselect(state, layerID, 'lines', lineID).updatedState;
    }

    return { updatedState: state };
  }

  static split(state: State, layerID: string, lineID: string, x: number, y: number): { updatedState: State; lines: List<LineProps> } {
    const s: any = state;
    let line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);
    let v0 = s.getIn(['scene', 'layers', layerID, 'vertices', line.vertices.get(0)]);
    let v1 = s.getIn(['scene', 'layers', layerID, 'vertices', line.vertices.get(1)]);
    let {x: x0, y: y0} = v0;
    let {x: x1, y: y1} = v1;

    let { updatedState: stateL1, line: line0 } = Line.create( state  , layerID, line.type, x0, y0, x, y, line.get('properties'));
    let { updatedState: stateL2, line: line1 } = Line.create( stateL1, layerID, line.type, x1, y1, x, y, line.get('properties'));
    state = stateL2;

    let splitPointOffset = GeometryUtils.pointPositionOnLineSegment(x0, y0, x1, y1, x, y);
    let minVertex = GeometryUtils.minVertex(v0, v1);

    line.holes.forEach((holeID: string) => {
      let hole = s.getIn(['scene', 'layers', layerID, 'holes', holeID]);

      let holeOffset = hole.offset;
      if (minVertex.x === x1 && minVertex.y === y1) {
        splitPointOffset = 1 - splitPointOffset;
        holeOffset = 1 - hole.offset;
      }

      if (holeOffset < splitPointOffset) {
        let offset = holeOffset / splitPointOffset;
        if (minVertex.x === x1 && minVertex.y === y1) {
          offset = 1 - offset;
        }
        state = Hole.create( state, layerID, hole.type, line0.id, offset, hole.properties ).updatedState;
      } else {
        let offset = (holeOffset - splitPointOffset) / (1 - splitPointOffset);
        if (minVertex.x === x1 && minVertex.y === y1) {
          offset = 1 - offset;
        }
        state = Hole.create( state, layerID, hole.type, line1.id, offset, hole.properties ).updatedState;
      }
    });

    //add splitted lines to the original line's group
    let lineGroups = s
      .getIn(['scene', 'groups'])
      .filter( (group: any) => {
        const lines = group.getIn(['elements', layerID, 'lines']);
        return lines && lines.contains(lineID);
      });

    lineGroups.forEach( (group: any) => {
      state = Group.addElement( state, group.id, layerID, 'lines', line0.id ).updatedState;
      state = Group.addElement( state, group.id, layerID, 'lines', line1.id ).updatedState;
    });

    state = Line.remove( state, layerID, lineID ).updatedState;

    return { updatedState: state, lines: List([line0, line1]) };
  }

  static addFromPoints(state: State, layerID: string, type: string, points: Array<{ x: number; y: number }>, properties?: any, holes?: any): { updatedState: State; lines: List<LineProps> } {
    return { updatedState: state, lines: List() };
  }

  static createAvoidingIntersections(state: State, layerID: string, type: string, x0: number, y0: number, x1: number, y1: number, oldProperties?: any, oldHoles?: any): { updatedState: State; lines: List<LineProps> } {
    return { updatedState: state, lines: List() };
  }

  static replaceVertex(state: State, layerID: string, lineID: string, vertexIndex: number, x: number, y: number): { updatedState: State; line: LineProps; vertex: any } {
    return { updatedState: state, line: { id: '', name: '', vertices: List(), type: '' }, vertex: null };
  }

  static selectToolDrawingLine(state: State, sceneComponentType: string): { updatedState: State } {
    const s: any = state;
    let snapElements = SnapSceneUtils.sceneSnapElements(s.scene, List(), s.snapMask);

    state = state.merge({
      mode: MODE_WAITING_DRAWING_LINE,
      snapElements: snapElements as any,
      drawingSupport: ImmutableMap({
        type: sceneComponentType
      })
    });

    return { updatedState: state };
  }

  static beginDrawingLine(state: State, layerID: string, x: number, y: number): { updatedState: State } {
    const s: any = state;
    const type = s.drawingSupport.get('type');

    // Создаем первую вершину
    let { updatedState: stateV0, vertex: v0 } = Vertex.add(state, layerID, x, y, 'lines', 'pending');
    state = stateV0;

    // Создаем линию с одной вершиной (вторая будет добавлена при updateDrawingLine)
    let lineID = IDBroker.acquireID();
    let line = s.catalog.factoryElement(type, {
      id: lineID,
      name: NameGenerator.generateName('lines', s.catalog.getIn(['elements', type, 'info', 'title']) || type),
      vertices: List([v0.id, '']),
      type
    });

    state = state.setIn(['scene', 'layers', layerID, 'lines', lineID], line);

    // Сохраняем информацию о рисовании
    state = state.merge({
      mode: MODE_DRAWING_LINE,
      drawingSupport: ImmutableMap({
        type,
        layerID,
        lineID,
        startVertexID: v0.id,
        startX: x,
        startY: y
      })
    });

    return { updatedState: state };
  }

  static updateDrawingLine(state: State, x: number, y: number): { updatedState: State } {
    const s: any = state;
    const drawingSupport = s.drawingSupport;
    const layerID = drawingSupport.get('layerID');
    const lineID = drawingSupport.get('lineID');
    const startVertexID = drawingSupport.get('startVertexID');

    if (!lineID) return { updatedState: state };

    // Проверяем, существует ли уже вторая вершина
    const line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);
    const existingVertexID = line.vertices.get(1);

    if (existingVertexID) {
      // Обновляем существующую вершину
      state = state.setIn(['scene', 'layers', layerID, 'vertices', existingVertexID, 'x'], x);
      state = state.setIn(['scene', 'layers', layerID, 'vertices', existingVertexID, 'y'], y);
    } else {
      // Создаем вторую вершину
      let { updatedState: stateV1, vertex: v1 } = Vertex.add(state, layerID, x, y, 'lines', lineID);
      state = stateV1;

      // Обновляем линию с ссылкой на вторую вершину
      state = state.setIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices'], List([startVertexID, v1.id]));

      // Обновляем первую вершину - добавляем ссылку на линию
      state = Vertex.addElement(state, layerID, startVertexID, 'lines', lineID).updatedState;
    }

    return { updatedState: state };
  }

  static endDrawingLine(state: State, x: number, y: number): { updatedState: State } {
    const s: any = state;
    const drawingSupport = s.drawingSupport;
    const layerID = drawingSupport.get('layerID');
    const lineID = drawingSupport.get('lineID');
    const type = drawingSupport.get('type');

    if (!lineID) return { updatedState: state };

    const line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);
    const secondVertexID = line.vertices.get(1);

    if (!secondVertexID) {
      // Если вторая вершина не была создана (клик без движения), удаляем линию
      state = Line.remove(state, layerID, lineID).updatedState;
    } else {
      // Обновляем вторую вершину с правильными координатами
      state = state.setIn(['scene', 'layers', layerID, 'vertices', secondVertexID, 'x'], x);
      state = state.setIn(['scene', 'layers', layerID, 'vertices', secondVertexID, 'y'], y);
    }

    // Сбрасываем состояние рисования, но сохраняем тип инструмента
    state = state.merge({
      mode: MODE_WAITING_DRAWING_LINE,
      drawingSupport: ImmutableMap({
        type
      })
    });

    return { updatedState: state };
  }

  static beginDraggingLine(state: State, layerID: string, lineID: string, x: number, y: number): { updatedState: State } {
    return { updatedState: state };
  }

  static updateDraggingLine(state: State, x: number, y: number): { updatedState: State } {
    return { updatedState: state };
  }

  static endDraggingLine(state: State, x: number, y: number): { updatedState: State } {
    return { updatedState: state };
  }

  static setProperties(state: State, layerID: string, lineID: string, properties: any): { updatedState: State } {
    return { updatedState: state };
  }

  static setJsProperties(state: State, layerID: string, lineID: string, properties: any): { updatedState: State } {
    return this.setProperties(state, layerID, lineID, fromJS(properties));
  }

  static updateProperties(state: State, layerID: string, lineID: string, properties: Map<string, any>): { updatedState: State } {
    return { updatedState: state };
  }

  static updateJsProperties(state: State, layerID: string, lineID: string, properties: Map<string, any>): { updatedState: State } {
    return this.updateProperties(state, layerID, lineID, fromJS(properties));
  }

  static setAttributes(state: State, layerID: string, lineID: string, lineAttributes: Map<string, any>): { updatedState: State } {
    return { updatedState: state };
  }

  static setVerticesCoords(state: State, layerID: string, lineID: string, x1: number, y1: number, x2: number, y2: number): { updatedState: State } {
    return { updatedState: state };
  }
}

export default Line;
