import { UPDATE_2D_CAMERA, SELECT_TOOL_PAN, SELECT_TOOL_ZOOM_IN, SELECT_TOOL_ZOOM_OUT } from '../types/Constants';

// Define the type of the action
interface Action {
  type: string;
  value?: any; // You can specify a more precise type based on your application's requirements
}

// Action creator for updating the camera view
export function updateCameraView(value: any): Action {
  return {
    type: UPDATE_2D_CAMERA,
    value,
  };
}

// Action creator for selecting the Pan tool
export function selectToolPan(): Action {
  return {
    type: SELECT_TOOL_PAN,
  };
}

// Action creator for selecting the Zoom Out tool
export function selectToolZoomOut(): Action {
  return {
    type: SELECT_TOOL_ZOOM_OUT,
  };
}

// Action creator for selecting the Zoom In tool
export function selectToolZoomIn(): Action {
  return {
    type: SELECT_TOOL_ZOOM_IN,
  };
}
