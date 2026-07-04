import { List, Map } from 'immutable';
import { Project, Area, Line, Hole, Item, Vertex } from './Export';
import {
  GraphInnerCycles,
  GeometryUtils,
  IDBroker
} from '../utils/Export';
import { Layer as LayerModel, State } from '../models';

function sameSet(a: any, b: any): boolean {
  if (!a || !b) return false;
  return a.every((item: any) => b.contains(item)) && b.every((item: any) => a.contains(item));
}

class Layer {
  static create(
    state: State,
    name?: string,
    altitude?: number
  ): { updatedState: State } {
    let layerID = IDBroker.acquireID();
    name = name || `layer ${layerID}`;
    altitude = altitude || 0;

    let layer = new LayerModel({ id: layerID, name, altitude });

    state = state.setIn(['scene', 'selectedLayer'], layerID);
    state = state.setIn(['scene', 'layers', layerID], layer);

    return { updatedState: state };
  }

  static select(state: State, layerID: string): { updatedState: State } {
    if (!(state as any).get('alterate')) state = Project.unselectAll(state).updatedState;
    state = state.setIn(['scene', 'selectedLayer'], layerID);

    return { updatedState: state };
  }

  static selectElement(
    state: State,
    layerID: string,
    elementPrototype: string,
    elementID: string
  ): { updatedState: State } {
    state = state.setIn(['scene', 'layers', layerID, elementPrototype, elementID, 'selected'], true);
    state = state.updateIn(['scene', 'layers', layerID, 'selected', elementPrototype], (elems: any) => (elems as List<string>).push(elementID));

    return { updatedState: state };
  }

  static unselect(
    state: State,
    layerID: string,
    elementPrototype: string,
    elementID: string
  ): { updatedState: State } {
    state = state.setIn(['scene', 'layers', layerID, elementPrototype, elementID, 'selected'], false);
    state = state.updateIn(['scene', 'layers', layerID, 'selected', elementPrototype], (elems: any) => (elems as List<string>).filter((el: string) => el !== elementID));
    return { updatedState: state };
  }

  static unselectAll(state: State, layerID: string): { updatedState: State } {
    const s: any = state;
    const { lines, holes, items, areas } = s.getIn(['scene', 'layers', layerID]) || {};

    if (lines) lines.forEach((line: any) => { state = Line.unselect(state, layerID, line.id).updatedState; });
    if (holes) holes.forEach((hole: any) => { state = Hole.unselect(state, layerID, hole.id).updatedState; });
    if (items) items.forEach((item: any) => { state = Item.unselect(state, layerID, item.id).updatedState; });
    if (areas) areas.forEach((area: any) => { state = Area.unselect(state, layerID, area.id).updatedState; });

    return { updatedState: state };
  }

  static setProperties(state: State, layerID: string, properties: any): { updatedState: State } {
    state = state.mergeIn(['scene', 'layers', layerID], properties);
    state = state.updateIn(['scene', 'layers'], (layers: any) => layers.sort((a: any, b: any) => a.altitude !== b.altitude ? a.altitude - b.altitude : a.order - b.order));

    return { updatedState: state };
  }

  static remove(state: State, layerID: string): { updatedState: State } {
    state = state.removeIn(['scene', 'layers', layerID]);

    state = state.setIn(
      ['scene', 'selectedLayer'],
      (state as any).scene.selectedLayer !== layerID ? (state as any).scene.selectedLayer : (state as any).scene.layers.first().id
    );

    return { updatedState: state };
  }

  static removeElement(
    state: State,
    layerID: string,
    elementPrototype: string,
    elementID: string
  ): { updatedState: State } {
    state = state.deleteIn(['scene', 'layers', layerID, elementPrototype, elementID]);

    return { updatedState: state };
  }

  static detectAndUpdateAreas(state: State, layerID: string): { updatedState: State } {
    const s: any = state;
    let verticesArray: [number, number][] = [];
    let linesArray: number[][];

    let vertexID_to_verticesArrayIndex: { [key: string]: number } = {};
    let verticesArrayIndex_to_vertexID: { [key: number]: string } = {};

    s.getIn(['scene', 'layers', layerID, 'vertices']).forEach((vertex: any) => {
      const verticesCount = verticesArray.push([vertex.x, vertex.y]);
      const latestVertexIndex = verticesCount - 1;
      vertexID_to_verticesArrayIndex[vertex.id] = latestVertexIndex;
      verticesArrayIndex_to_vertexID[latestVertexIndex] = vertex.id;
    });

    linesArray = s.getIn(['scene', 'layers', layerID, 'lines'])
      .map((line: any) => line.vertices.map((vertexID: string) => vertexID_to_verticesArrayIndex[vertexID]).toArray());

    let innerCyclesByVerticesArrayIndex = GraphInnerCycles.calculateInnerCycles(verticesArray, linesArray);

    let innerCyclesByVerticesID = List(innerCyclesByVerticesArrayIndex)
      .map((cycle: any) => List(cycle.map((vertexIndex: number) => verticesArrayIndex_to_vertexID[vertexIndex])));

    innerCyclesByVerticesID = innerCyclesByVerticesID.map((area: any) =>
      GraphInnerCycles.isClockWiseOrder(area.map((vertexID: string) => s.getIn(['scene', 'layers', layerID, 'vertices', vertexID]))) ? area.reverse() : area
    );

    let areaIDs: string[] = [];

    s.getIn(['scene', 'layers', layerID, 'areas']).forEach((area: any) => {
      let areaInUse = innerCyclesByVerticesID.some((vertices: any) => sameSet(vertices, area.vertices));
      if (!areaInUse) {
        state = Area.remove(state, layerID, area.id).updatedState;
      }
    });

    innerCyclesByVerticesID.forEach((cycle: any, ind: number) => {
      let areaInUse = s.getIn(['scene', 'layers', layerID, 'areas']).find((area: any) => sameSet(area.vertices, cycle));

      if (areaInUse) {
        areaIDs[ind] = areaInUse.id;
        state = state.setIn(['scene', 'layers', layerID, 'areas', areaIDs[ind], 'holes'], List());
      } else {
        let areaVerticesCoords = cycle.map((vertexID: string) => s.getIn(['scene', 'layers', layerID, 'vertices', vertexID]));
        let resultAdd = Area.add(state, layerID, 'area', areaVerticesCoords, s.catalog);

        areaIDs[ind] = resultAdd.area.id;
        state = resultAdd.updatedState;
      }
    });

    let verticesCoordsForArea = areaIDs.map((id: string) => {
      let vertices = s.getIn(['scene', 'layers', layerID, 'areas', id]).vertices.map((vertexID: string) => {
        let { x, y } = s.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);
        return List([x, y]);
      });
      return { id, vertices };
    });

    let i, j;
    for (i = 0; i < verticesCoordsForArea.length; i++) {
      let holesList = List();
      let areaVerticesList = verticesCoordsForArea[i].vertices.flatten().toArray();
      for (j = 0; j < verticesCoordsForArea.length; j++) {
        if (i !== j) {
          let isHole = GeometryUtils.containsPoint(areaVerticesList,
            verticesCoordsForArea[j].vertices.get(0).get(0),
            verticesCoordsForArea[j].vertices.get(0).get(1));
          if (isHole) {
            holesList = holesList.push(verticesCoordsForArea[j].id);
          }
        }
      }
      state = state.setIn(['scene', 'layers', layerID, 'areas', verticesCoordsForArea[i].id, 'holes'], holesList);
    }

    areaIDs.forEach((areaID: string) => {
      let doubleHoles = new Set();
      let areaHoles: any = s.getIn(['scene', 'layers', layerID, 'areas', areaID, 'holes']);
      areaHoles.forEach((areaHoleID: string) => {
        let holesOfholes = s.getIn(['scene', 'layers', layerID, 'areas', areaHoleID, 'holes']);
        holesOfholes.forEach((holeID: string) => {
          if (areaHoles.indexOf(holeID) !== -1) doubleHoles.add(holeID);
        });
      });
      doubleHoles.forEach((doubleHoleID: any) => {
        areaHoles = areaHoles.remove(areaHoles.indexOf(doubleHoleID));
      });
      state = state.setIn(['scene', 'layers', layerID, 'areas', areaID, 'holes'], areaHoles);
    });

    return { updatedState: state };
  }

  static removeZeroLengthLines(state: State, layerID: string): { updatedState: State } {
    const s: any = state;
    let updatedState = s.getIn(['scene', 'layers', layerID, 'lines']).reduce(
      (newState: State, line: any) => {
        let v_id0 = line.getIn(['vertices', 0]);
        let v_id1 = line.getIn(['vertices', 1]);

        let v0 = newState.getIn(['scene', 'layers', layerID, 'vertices', v_id0]);
        let v1 = newState.getIn(['scene', 'layers', layerID, 'vertices', v_id1]);

        if (GeometryUtils.verticesDistance(v0 as any, v1 as any) === 0) {
          newState = Line.remove(newState, layerID, line.id).updatedState;
        }

        return newState;
      },
      state
    );

    return { updatedState };
  }

  static mergeEqualsVertices(state: State, layerID: string, vertexID: string): { updatedState: State } {
    const s: any = state;
    let vertex = s.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);

    let doubleVertices = s.getIn(['scene', 'layers', layerID, 'vertices'])
      .filter((v: any) => {
        return (
          v.id !== vertexID &&
          GeometryUtils.samePoints(vertex, v)
        );
      });

    if (doubleVertices.isEmpty()) return { updatedState: state };

    doubleVertices.forEach((doubleVertex: any) => {
      let reduced = doubleVertex.lines.reduce(
        (reducedState: State, lineID: string) => {
          reducedState = reducedState.updateIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices'], (vertices: any) => {
            if (vertices) {
              return vertices.map((v: string) => v === doubleVertex.id ? vertexID : v);
            }
          });
          reducedState = Vertex.addElement(reducedState, layerID, vertexID, 'lines', lineID).updatedState;

          return reducedState;
        },
        state
      );

      let biReduced = doubleVertex.areas.reduce(
        (reducedState: State, areaID: string) => {
          reducedState = reducedState.updateIn(['scene', 'layers', layerID, 'areas', areaID, 'vertices'], (vertices: any) => {
            if (vertices) return vertices.map((v: string) => v === doubleVertex.id ? vertexID : v);
          });
          reducedState = Vertex.addElement(reducedState, layerID, vertexID, 'areas', areaID).updatedState;

          return reducedState;
        },
        reduced
      );

      state = Vertex.remove(biReduced, layerID, doubleVertex.id, null, null, true).updatedState;
    });

    return { updatedState: state };
  }

  static setPropertiesOnSelected(state: State, layerID: string, properties: any): { updatedState: State } {
    const s: any = state;
    let selected = s.getIn(['scene', 'layers', layerID, 'selected']);

    selected.lines.forEach((lineID: string) => state = Line.setProperties(state, layerID, lineID, properties).updatedState);
    selected.holes.forEach((holeID: string) => state = Hole.setProperties(state, layerID, holeID, properties).updatedState);
    selected.areas.forEach((areaID: string) => state = Area.setProperties(state, layerID, areaID, properties).updatedState);
    selected.items.forEach((itemID: string) => state = Item.setProperties(state, layerID, itemID, properties).updatedState);

    return { updatedState: state };
  }

  static updatePropertiesOnSelected(state: State, layerID: string, properties: any): { updatedState: State } {
    const s: any = state;
    let selected = s.getIn(['scene', 'layers', layerID, 'selected']);

    selected.lines.forEach((lineID: string) => state = Line.updateProperties(state, layerID, lineID, properties).updatedState);
    selected.holes.forEach((holeID: string) => state = Hole.updateProperties(state, layerID, holeID, properties).updatedState);
    selected.areas.forEach((areaID: string) => state = Area.updateProperties(state, layerID, areaID, properties).updatedState);
    selected.items.forEach((itemID: string) => state = Item.updateProperties(state, layerID, itemID, properties).updatedState);

    return { updatedState: state };
  }

  static setAttributesOnSelected(state: State, layerID: string, attributes: any): { updatedState: State } {
    const s: any = state;
    let selected = s.getIn(['scene', 'layers', layerID, 'selected']);

    selected.lines.forEach((lineID: string) => state = Line.setAttributes(state, layerID, lineID, attributes).updatedState);
    selected.holes.forEach((holeID: string) => state = Hole.setAttributes(state, layerID, holeID, attributes).updatedState);
    selected.items.forEach((itemID: string) => state = Item.setAttributes(state, layerID, itemID, attributes).updatedState);

    return { updatedState: state };
  }
}

export default Layer;
