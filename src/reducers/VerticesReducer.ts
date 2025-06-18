import {
    BEGIN_DRAGGING_VERTEX,
    UPDATE_DRAGGING_VERTEX,
    END_DRAGGING_VERTEX
  } from '../types/Constants';
  import { Vertex } from '../class/Export';
  
  // Определяем типы для действий
  interface BeginDraggingVertexAction {
    type: typeof BEGIN_DRAGGING_VERTEX;
    layerID: string;  // assuming layerID is a string
    vertexID: string; // assuming vertexID is a string
    x: number;
    y: number;
  }
  
  interface UpdateDraggingVertexAction {
    type: typeof UPDATE_DRAGGING_VERTEX;
    x: number;
    y: number;
  }
  
  interface EndDraggingVertexAction {
    type: typeof END_DRAGGING_VERTEX;
    x: number;
    y: number;
  }
  
  // Объединяем типы действий
  type Action =
    | BeginDraggingVertexAction
    | UpdateDraggingVertexAction
    | EndDraggingVertexAction;
  
  // Определяем тип состояния
  interface State {
    // Определите тут структуру вашего состояния
  }
  
  // Функция редьюсера
  const vertexReducer = (state: State, action: Action): State => {
    switch (action.type) {
      case BEGIN_DRAGGING_VERTEX:
        return Vertex.beginDraggingVertex(state, action.layerID, action.vertexID, action.x, action.y).updatedState;
  
      case UPDATE_DRAGGING_VERTEX:
        return Vertex.updateDraggingVertex(state, action.x, action.y).updatedState;
  
      case END_DRAGGING_VERTEX:
        return Vertex.endDraggingVertex(state, action.x, action.y).updatedState;
  
      default:
        return state;
    }
  };
  
  export default vertexReducer;
  