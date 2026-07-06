import {
    UPDATE_2D_CAMERA,
    SELECT_TOOL_PAN,
    SELECT_TOOL_ZOOM_IN,
    SELECT_TOOL_ZOOM_OUT,
    MODE_2D_PAN,
    MODE_2D_ZOOM_IN,
    MODE_2D_ZOOM_OUT
  } from '../types/Constants';
  import { Map, is } from 'immutable';
  
  // Define the action types
  type Action =
    | { type: typeof UPDATE_2D_CAMERA; value: any }
    | { type: typeof SELECT_TOOL_PAN }
    | { type: typeof SELECT_TOOL_ZOOM_IN }
    | { type: typeof SELECT_TOOL_ZOOM_OUT };
  
  // The reducer function - работает с полным State (Immutable Record)
  export default function Viewer2dReducer(state: any, action: Action): any {
    switch (action.type) {
      case UPDATE_2D_CAMERA: {
        const newViewer2D = Map(action.value);
        const oldViewer2D = state.get('viewer2D');
        // Предотвращаем бесконечный цикл: если значение не изменилось, возвращаем тот же state
        if (oldViewer2D && is(oldViewer2D, newViewer2D)) {
          return state;
        }
        return state.set('viewer2D', newViewer2D);
      }
  
      case SELECT_TOOL_PAN:
        return state.set('mode', MODE_2D_PAN);
  
      case SELECT_TOOL_ZOOM_IN:
        return state.set('mode', MODE_2D_ZOOM_IN);
  
      case SELECT_TOOL_ZOOM_OUT:
        return state.set('mode', MODE_2D_ZOOM_OUT);
      
      default:
        return state;
    }
  }
  