import {
  PROJECT_ACTIONS,
  VIEWER2D_ACTIONS,
  VIEWER3D_ACTIONS,
  GROUP_ACTIONS,
  ITEMS_ACTIONS,
  HOLE_ACTIONS,
  LINE_ACTIONS,
  AREA_ACTIONS,
  SCENE_ACTIONS,
  VERTEX_ACTIONS
} from '../types/Constants';

import {
  FloorPlanDesignerAreasReducer,
  FloorPlanDesignerHolesReducer,
  FloorPlanDesignerItemsReducer,
  FloorPlanDesignerLinesReducer,
  FloorPlanDesignerGroupsReducer,
  FloorPlanDesignerProjectReducer,
  FloorPlanDesignerSceneReducer,
  FloorPlanDesignerVerticesReducer,
  FloorPlanDesignerViewer2dReducer
} from './Export';

import {State} from '../models';

export const initialState = new State();

export default function appReducer(state: any, action: any): any {
  if( PROJECT_ACTIONS[action.type] ) return FloorPlanDesignerProjectReducer(state, action);
  if( VIEWER2D_ACTIONS[action.type] ) return FloorPlanDesignerViewer2dReducer(state, action);
  if( ITEMS_ACTIONS[action.type] ) return FloorPlanDesignerItemsReducer(state, action);
  if( HOLE_ACTIONS[action.type] ) return FloorPlanDesignerHolesReducer(state, action);
  if( LINE_ACTIONS[action.type] ) return FloorPlanDesignerLinesReducer(state, action);
  if( AREA_ACTIONS[action.type] ) return FloorPlanDesignerAreasReducer(state, action);
  if( GROUP_ACTIONS[action.type] ) return FloorPlanDesignerGroupsReducer(state, action);
  if( SCENE_ACTIONS[action.type] ) return FloorPlanDesignerSceneReducer(state, action);
  if( VERTEX_ACTIONS[action.type] ) return FloorPlanDesignerVerticesReducer(state, action);

  return state || initialState;
};
