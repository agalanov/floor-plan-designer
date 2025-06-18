import { Layer, Group } from './Export';
import { IDBroker, NameGenerator } from '../utils/export';
import { Map, fromJS, List, Map as ImmutableMap } from 'immutable';
import {
  MODE_IDLE,
  MODE_DRAWING_ITEM,
  MODE_DRAGGING_ITEM,
  MODE_ROTATING_ITEM
} from '../types/Constants';

interface ItemProperties {
  id: string;
  name: string;
  type: string;
  width: number;
  height: number;
  x: number;
  y: number;
  rotation: number;
}

interface DrawingSupport {
  type: string;
  currentID?: string;
}

interface DraggingSupport {
  layerID: string;
  itemID: string;
  startPointX: number;
  startPointY: number;
  originalX: number;
  originalY: number;
}

interface State {
  catalog: any; // Определите более точно, исходя из структуры вашего каталога
  mode: string;
  drawingSupport: ImmutableMap<string, any>;
  draggingSupport: ImmutableMap<string, any>;
  scene: ImmutableMap<string, any>;
}

class Item {

  static create(
    state: State, 
    layerID: string, 
    type: string, 
    x: number, 
    y: number, 
    width: number, 
    height: number, 
    rotation: number
  ): { updatedState: State; item: ImmutableMap<string, any> } {
    const itemID = IDBroker.acquireID();

    const item = state.catalog.factoryElement(type, {
      id: itemID,
      name: NameGenerator.generateName('items', state.catalog.getIn(['elements', type, 'info', 'title'])),
      type,
      height,
      width,
      x,
      y,
      rotation
    });

    state = state.setIn(['scene', 'layers', layerID, 'items', itemID], item);

    return { updatedState: state, item };
  }

  static select(state: State, layerID: string, itemID: string): { updatedState: State } {
    state = Layer.select(state, layerID).updatedState;
    state = Layer.selectElement(state, layerID, 'items', itemID).updatedState;

    return { updatedState: state };
  }

  static remove(state: State, layerID: string, itemID: string): { updatedState: State } {
    state = this.unselect(state, layerID, itemID).updatedState;
    state = Layer.removeElement(state, layerID, 'items', itemID).updatedState;

    state.getIn(['scene', 'groups']).forEach(group => {
      state = Group.removeElement(state, group.id, layerID, 'items', itemID).updatedState;
    });

    return { updatedState: state };
  }

  static unselect(state: State, layerID: string, itemID: string): { updatedState: State } {
    state = Layer.unselect(state, layerID, 'items', itemID).updatedState;
    return { updatedState: state };
  }

  static selectToolDrawingItem(state: State, sceneComponentType: string): { updatedState: State } {
    state = state.merge({
      mode: MODE_DRAWING_ITEM,
      drawingSupport: ImmutableMap({
        type: sceneComponentType
      } as DrawingSupport)
    });

    return { updatedState: state };
  }

  static updateDrawingItem(state: State, layerID: string, x: number, y: number): { updatedState: State } {
    if (state.hasIn(['drawingSupport', 'currentID'])) {
      state = state.updateIn(['scene', 'layers', layerID, 'items', state.getIn(['drawingSupport', 'currentID'])], item => item.merge({ x, y }));
    }
    else {
      const { updatedState: stateI, item } = this.create(state, layerID, state.getIn(['drawingSupport', 'type']), x, y, 200, 100, 0);
      state = Item.select(stateI, layerID, item.id).updatedState;
      state = state.setIn(['drawingSupport', 'currentID'], item.id);
    }

    return { updatedState: state };
  }

  static endDrawingItem(state: State, layerID: string, x: number, y: number): { updatedState: State } {
    const catalog = state.catalog;
    state = this.updateDrawingItem(state, layerID, x, y).updatedState;
    state = Layer.unselectAll(state, layerID).updatedState;
    state = state.merge({
      drawingSupport: ImmutableMap({
        type: state.drawingSupport.get('type')
      })
    });

    return { updatedState: state };
  }

  static beginDraggingItem(state: State, layerID: string, itemID: string, x: number, y: number): { updatedState: State } {
    const item = state.getIn(['scene', 'layers', layerID, 'items', itemID]);

    state = state.merge({
      mode: MODE_DRAGGING_ITEM,
      draggingSupport: ImmutableMap({
        layerID,
        itemID,
        startPointX: x,
        startPointY: y,
        originalX: item.x,
        originalY: item.y
      } as DraggingSupport)
    });

    return { updatedState: state };
  }

  static updateDraggingItem(state: State, x: number, y: number): { updatedState: State } {
    const { draggingSupport, scene } = state;

    const layerID = draggingSupport.get('layerID');
    const itemID = draggingSupport.get('itemID');
    const startPointX = draggingSupport.get('startPointX');
    const startPointY = draggingSupport.get('startPointY');
    const originalX = draggingSupport.get('originalX');
    const originalY = draggingSupport.get('originalY');

    const diffX = startPointX - x;
    const diffY = startPointY - y;

    let item = scene.getIn(['layers', layerID, 'items', itemID]);
    item = item.merge({
      x: originalX - diffX,
      y: originalY - diffY
    });

    state = state.merge({
      scene: scene.mergeIn(['layers', layerID, 'items', itemID], item)
    });

    return { updatedState: state };
  }

  static endDraggingItem(state: State, x: number, y: number): { updatedState: State } {
    state = this.updateDraggingItem(state, x, y).updatedState;
    state = state.merge({ mode: MODE_IDLE });

    return { updatedState: state };
  }

  static beginRotatingItem(state: State, layerID: string, itemID: string, x: number, y: number): { updatedState: State } {
    state = state.merge({
      mode: MODE_ROTATING_ITEM,
      rotatingSupport: ImmutableMap({
        layerID,
        itemID
      })
    });

    return { updatedState: state };
  }

  static updateRotatingItem(state: State, x: number, y: number): { updatedState: State } {
    const { rotatingSupport, scene } = state;

    const layerID = rotatingSupport.get('layerID');
    const itemID = rotatingSupport.get('itemID');
    const item = state.getIn(['scene', 'layers', layerID, 'items', itemID]);

    const deltaX = x - item.x;
    const deltaY = y - item.y;
    let rotation = Math.atan2(deltaY, deltaX) * 180 / Math.PI - 90;

    if (-5 < rotation && rotation < 5) rotation = 0;
    if (-95 < rotation && rotation < -85) rotation = -90;
    if (-185 < rotation && rotation < -175) rotation = -180;
    if (85 < rotation && rotation < 90) rotation = 90;
    if (-270 < rotation && rotation < -265) rotation = 90;

    item = item.merge({
      rotation,
    });

    state = state.merge({
      scene: scene.mergeIn(['layers', layerID, 'items', itemID], item)
    });

    return { updatedState: state };
  }

  static endRotatingItem(state: State, x: number, y: number): { updatedState: State } {
    state = this.updateRotatingItem(state, x, y).updatedState;
    state = state.merge({ mode: MODE_IDLE });

    return { updatedState: state };
  }

  static setProperties(state: State, layerID: string, itemID: string, properties: any): { updatedState: State } {
    state = state.mergeIn(['scene', 'layers', layerID, 'items', itemID, 'properties'], properties);
    return { updatedState: state };
  }

  static setJsProperties(state: State, layerID: string, itemID: string, properties: any): { updatedState: State } {
    return this.setProperties(state, layerID, itemID, fromJS(properties));
  }

  static updateProperties(state: State, layerID: string, itemID: string, properties: any): { updatedState: State } {
    properties.forEach((v: any, k: any) => {
      if (state.hasIn(['scene', 'layers', layerID, 'items', itemID, 'properties', k])) {
        state = state.mergeIn(['scene', 'layers', layerID, 'items', itemID, 'properties', k], v);
      }
    });

    return { updatedState: state };
  }

  static updateJsProperties(state: State, layerID: string, itemID: string, properties: any): { updatedState: State } {
    return this.updateProperties(state, layerID, itemID, fromJS(properties));
  }

  static setAttributes(state: State, layerID: string, itemID: string, itemAttributes: any): { updatedState: State } {
    state = state.mergeIn(['scene', 'layers', layerID, 'items', itemID], itemAttributes);
    return { updatedState: state };
  }

  static setJsAttributes(state: State, layerID: string, itemID: string, itemAttributes: any): { updatedState: State } {
    itemAttributes = fromJS(itemAttributes);
    return this.setAttributes(state, layerID, itemID, itemAttributes);
  }

}

export default Item;
