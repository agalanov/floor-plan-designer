import { fromJS, Map } from 'immutable';
import { Layer, Vertex, Group } from './Export';
import {
  IDBroker,
  NameGenerator
} from '../utils/Export';
import { Area as AreaModel, Catalog, State, Group as GroupModel } from '../models';

// Определим типы
interface VertexCoordinates {
  x: number;
  y: number;
}

interface AreaProperties {
  // Добавьте необходимые свойства Area
  [key: string]: any;
}

class Area {
  static add(
    state: State,
    layerID: string,
    type: string,
    verticesCoords: VertexCoordinates[],
    catalog: Catalog
  ): { updatedState: State; area: AreaModel } {
    let area: AreaModel | null = null;

    let layer_0 = state.getIn(['scene', 'layers', layerID]); // from js tmp

    let layer = state.scene.layers.get(layerID);

    layer = layer?.withMutations(layer => {
      let areaID = IDBroker.acquireID();

      let vertices = verticesCoords.map(v => 
        Vertex.add(state, layerID, v.x, v.y, 'areas', areaID).vertex.id
      );

      area = catalog.factoryElement(type, {
        id: areaID,
        name: NameGenerator.generateName('areas', catalog.getIn(['elements', type, 'info', 'title']) as string),
        type,
        prototype: 'areas',
        vertices
      }) as AreaModel;

      layer.setIn(['areas', areaID], area);
    });

    state = state.setIn(['scene', 'layers', layerID], layer);

    if (area === null) {
      throw new Error("Area was not initialized");
    }
    return { updatedState: state, area };
  }

  static select(state: State, layerID: string, areaID: string): { updatedState: State } {
    state = Layer.select(state, layerID).updatedState;
    state = Layer.selectElement(state, layerID, 'areas', areaID).updatedState;

    return { updatedState: state };
  }

  static remove(state: State, layerID: string, areaID: string): { updatedState: State } {
    let area = state.getIn(['scene', 'layers', layerID, 'areas', areaID]) as AreaModel;
  
    if (area.selected) {
      state = this.unselect(state, layerID, areaID).updatedState;
    }
  
    // Обработка vertices с помощью цикла
    for (const vertex of Array.from(area.vertices)) {
      state = Vertex.remove(state, layerID, vertex.id, 'areas', areaID, false).updatedState;
    }
  
    // Удаление области
    state = state.deleteIn(['scene', 'layers', layerID, 'areas', areaID]);
  
    // Обработка групп
    const groups = state.getIn(['scene', 'groups']) as Map<string, GroupModel>;
    if (groups) {
      groups.forEach(group => {
        state = Group.removeElement(state, group.id, layerID, 'areas', areaID).updatedState; 
      });
    }
  
    return { updatedState: state };
  }
  

  static unselect(state: State, layerID: string, areaID: string): { updatedState: State } {
    state = Layer.unselect(state, layerID, 'areas', areaID).updatedState;

    return { updatedState: state };
  }

  static setProperties(state: State, layerID: string, areaID: string, properties: AreaProperties): { updatedState: State } {
    state = state.mergeIn(['scene', 'layers', layerID, 'areas', areaID, 'properties'], properties);

    return { updatedState: state };
  }

  static setJsProperties(state: State, layerID: string, areaID: string, properties: AreaProperties): { updatedState: State } {
    return this.setProperties(state, layerID, areaID, fromJS(properties));
  }

  static updateProperties(state: State, layerID: string, areaID: string, properties: Map<string, any>): { updatedState: State } {
    properties.forEach((v, k) => {
      if (state.hasIn(['scene', 'layers', layerID, 'areas', areaID, 'properties', k])) {
        state = state.mergeIn(['scene', 'layers', layerID, 'areas', areaID, 'properties', k], v);
      }
    });

    return { updatedState: state };
  }

  static updateJsProperties(state: State, layerID: string, areaID: string, properties: Map<string, any>): { updatedState: State } {
    return this.updateProperties(state, layerID, areaID, fromJS(properties));
  }

  static setAttributes(state: State): { updatedState: State } {
    return { updatedState: state };
  }
}

export default Area;
