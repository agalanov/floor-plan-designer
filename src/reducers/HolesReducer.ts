import { Hole } from '../class/Export';
import { history } from '../utils/Export';
import {
  SELECT_TOOL_DRAWING_HOLE,
  UPDATE_DRAWING_HOLE,
  END_DRAWING_HOLE,
  BEGIN_DRAGGING_HOLE,
  UPDATE_DRAGGING_HOLE,
  END_DRAGGING_HOLE,
  SELECT_HOLE,
} from '../types/Constants';

// Определяем типы для состояния и действия
interface State {
  sceneHistory: any; // Уточните тип, если это возможно
  scene: any; // Уточните тип, если это возможно
  // Добавьте другие необходимые поля состояния
}

interface Action {
  type: string;
  layerID?: string;
  holeID?: string;
  x: number;
  y: number;
  sceneComponentType?: string;
}

export default function reducer(state: State, action: Action): State {
  switch (action.type) {
    case SELECT_TOOL_DRAWING_HOLE:
      state = { ...state, sceneHistory: history.historyPush(state.sceneHistory, state.scene) };
      return Hole.selectToolDrawingHole(state, action.sceneComponentType).updatedState;

    case UPDATE_DRAWING_HOLE:
      return Hole.updateDrawingHole(state, action.layerID, action.x, action.y).updatedState;

    case END_DRAWING_HOLE:
      state = { ...state, sceneHistory: history.historyPush(state.sceneHistory, state.scene) };
      return Hole.endDrawingHole(state, action.layerID, action.x, action.y).updatedState;

    case BEGIN_DRAGGING_HOLE:
      state = { ...state, sceneHistory: history.historyPush(state.sceneHistory, state.scene) };
      return Hole.beginDraggingHole(state, action.layerID, action.holeID, action.x, action.y).updatedState;

    case UPDATE_DRAGGING_HOLE:
      return Hole.updateDraggingHole(state, action.x, action.y).updatedState;

    case END_DRAGGING_HOLE:
      state = { ...state, sceneHistory: history.historyPush(state.sceneHistory, state.scene) };
      return Hole.endDraggingHole(state, action.x, action.y).updatedState;

    case SELECT_HOLE:
      return Hole.select(state, action.layerID, action.holeID).updatedState;

    default:
      return state;
  }
}
