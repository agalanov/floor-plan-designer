import {
    UPDATE_2D_CAMERA,
    SELECT_TOOL_PAN,
    SELECT_TOOL_ZOOM_IN,
    SELECT_TOOL_ZOOM_OUT,
    MODE_2D_PAN,
    MODE_2D_ZOOM_IN,
    MODE_2D_ZOOM_OUT
  } from '../types/Constants';
  import { fromJS, Map } from 'immutable';
  
  // Define the action types
  type Action = 
    | { type: typeof UPDATE_2D_CAMERA; value: any }
    | { type: typeof SELECT_TOOL_PAN }
    | { type: typeof SELECT_TOOL_ZOOM_IN }
    | { type: typeof SELECT_TOOL_ZOOM_OUT };
  
  // Define the state type
  interface Viewer2dState extends Map<string, any> {}
  
  const initialState: Viewer2dState = fromJS({
    mode: null,
    viewer2d: {
      state: {}
    }
  });
  
  // The reducer function
  export default function Viewer2dReducer(state: Viewer2dState = initialState, action: Action): Viewer2dState {
    switch (action.type) {
      case UPDATE_2D_CAMERA:
        return state.merge({viewer2D: action.value});
  
      case SELECT_TOOL_PAN:
        return state.set('mode', MODE_2D_PAN);
  
      case SELECT_TOOL_ZOOM_IN:
        return state.set('mode', MODE_2D_ZOOM_IN);
  
      case SELECT_TOOL_ZOOM_OUT:
        return state.set('mode', MODE_2D_ZOOM_OUT);
      
      default:
        return state; // Return unchanged state for unknown actions
    }
  }
  