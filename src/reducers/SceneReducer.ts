import { Layer } from '../class/Export';
import { history } from '../utils/Export';
import {
  ADD_LAYER,
  SELECT_LAYER,
  SET_LAYER_PROPERTIES,
  REMOVE_LAYER,
} from '../types/Constants';

// Определяем интерфейс состояния
interface LayerState {
  sceneHistory: any; // Замените `any` на конкретный тип, если известен
  scene: any; // Также замените `any` на конкретный тип
  // ... добавьте другие свойства состояния, если они есть
}

// Определяем интерфейс действия
interface Action {
  type: string;
  name?: string; // необязательное поле для данного действия
  layerID?: string; // необязательное поле для данного действия
  altitude?: number; // необязательное поле для данного действия
  properties?: any; // Замените `any` на конкретный тип, если известен
}

// Начальное состояние
const initialState: LayerState = {
  sceneHistory: [],
  scene: {}, // Замените на конкретное начальное состояние
  // ... добавьте другие свойства состояния
};

export default function sceneReducer(state: LayerState = initialState, action: Action): LayerState {
  // Обновляем историю сцены
  state = {
    ...state,
    sceneHistory: history.historyPush(state.sceneHistory, state.scene),
  };

  switch (action.type) {
    case ADD_LAYER:
      return Layer.create(state, action.name, action.altitude).updatedState;

    case SELECT_LAYER:
      return Layer.select(state, action.layerID).updatedState;

    case SET_LAYER_PROPERTIES:
      return Layer.setProperties(state, action.layerID, action.properties).updatedState;

    case REMOVE_LAYER:
      return Layer.remove(state, action.layerID).updatedState;

    default:
      return state;
  }
}
