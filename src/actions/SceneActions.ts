import { SELECT_LAYER, ADD_LAYER, SET_LAYER_PROPERTIES, REMOVE_LAYER } from '../types/Constants';

// Определяем типы для свойств действия
interface SelectLayerAction {
  type: typeof SELECT_LAYER;
  layerID: string;
}

interface AddLayerAction {
  type: typeof ADD_LAYER;
  name: string;
  altitude: number;
}

interface SetLayerPropertiesAction {
  type: typeof SET_LAYER_PROPERTIES;
  layerID: string;
  properties: Record<string, any>; // или определите более строгий тип для свойств, если известно
}

interface RemoveLayerAction {
  type: typeof REMOVE_LAYER;
  layerID: string;
}

// Объединяем все действия в один тип (если нужно, для обработки в редьюсере)
type LayerActionTypes = 
  | SelectLayerAction 
  | AddLayerAction 
  | SetLayerPropertiesAction 
  | RemoveLayerAction;

// Action creators
export function selectLayer(layerID: string): SelectLayerAction {
  return {
    type: SELECT_LAYER,
    layerID,
  };
}

export function addLayer(name: string, altitude: number): AddLayerAction {
  return {
    type: ADD_LAYER,
    name,
    altitude,
  };
}

export function setLayerProperties(layerID: string, properties: Record<string, any>): SetLayerPropertiesAction {
  return {
    type: SET_LAYER_PROPERTIES,
    layerID,
    properties,
  };
}

export function removeLayer(layerID: string): RemoveLayerAction {
  return {
    type: REMOVE_LAYER,
    layerID,
  };
}
