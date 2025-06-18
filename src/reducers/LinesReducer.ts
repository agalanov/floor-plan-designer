import { Line } from '../class/Export';
import { history } from '../utils/export';
import {
  SELECT_TOOL_DRAWING_LINE,
  BEGIN_DRAWING_LINE,
  UPDATE_DRAWING_LINE,
  END_DRAWING_LINE,
  BEGIN_DRAGGING_LINE,
  UPDATE_DRAGGING_LINE,
  END_DRAGGING_LINE,
  SELECT_LINE
} from '../types/Constants';

// Определим типы для initial state и actions
interface State {
  sceneHistory: any; // Замените 'any' на конкретный тип, если он известен
  scene: any; // Замените 'any' на конкретный тип, если он известен
  // Добавьте другие свойства, если это необходимо
}

interface Action {
  type: string;
  sceneComponentType?: string; // Добавьте нужные свойства
  layerID?: string; // или number, в зависимости от реализаций
  lineID?: string; // или number, в зависимости от реализаций
  x?: number;
  y?: number;
}

// Здесь интерфейс вашего редьюсера
const drawingLineReducer = (state: State, action: Action): State => {
  switch (action.type) {
    case SELECT_TOOL_DRAWING_LINE:
      return Line.selectToolDrawingLine(state, action.sceneComponentType).updatedState;

    case BEGIN_DRAWING_LINE:
      state = state.merge({ sceneHistory: history.historyPush(state.sceneHistory, state.scene) });
      return Line.beginDrawingLine(state, action.layerID, action.x!, action.y!).updatedState; // используем '!' потому что x и y могут быть undefined

    case UPDATE_DRAWING_LINE:
      return Line.updateDrawingLine(state, action.x!, action.y!).updatedState; // используем '!' 

    case END_DRAWING_LINE:
      state = state.merge({ sceneHistory: history.historyPush(state.sceneHistory, state.scene) });
      return Line.endDrawingLine(state, action.x!, action.y!).updatedState; // используем '!' 

    case BEGIN_DRAGGING_LINE:
      state = state.merge({ sceneHistory: history.historyPush(state.sceneHistory, state.scene) });
      return Line.beginDraggingLine(state, action.layerID, action.lineID, action.x!, action.y!).updatedState; // используем '!' 

    case UPDATE_DRAGGING_LINE:
      return Line.updateDraggingLine(state, action.x!, action.y!).updatedState; // используем '!' 

    case END_DRAGGING_LINE:
      state = state.merge({ sceneHistory: history.historyPush(state.sceneHistory, state.scene) });
      return Line.endDraggingLine(state, action.x!, action.y!).updatedState; // используем '!' 

    case SELECT_LINE:
      return Line.select(state, action.layerID, action.lineID).updatedState; // используем '!' 

    default:
      return state;
  }
}

export default drawingLineReducer;
