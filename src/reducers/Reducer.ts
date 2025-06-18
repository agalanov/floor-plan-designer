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

export default function appReducer(state, action) {
  if( PROJECT_ACTIONS[action.type] ) return FloorPlanDesignerProjectReducer(...arguments);
  if( VIEWER2D_ACTIONS[action.type] ) return FloorPlanDesignerViewer2dReducer(...arguments);
  if( ITEMS_ACTIONS[action.type] ) return FloorPlanDesignerItemsReducer(...arguments);
  if( HOLE_ACTIONS[action.type] ) return FloorPlanDesignerHolesReducer(...arguments);
  if( LINE_ACTIONS[action.type] ) return FloorPlanDesignerLinesReducer(...arguments);
  if( AREA_ACTIONS[action.type] ) return FloorPlanDesignerAreasReducer(...arguments);
  if( GROUP_ACTIONS[action.type] ) return FloorPlanDesignerGroupsReducer(...arguments);
  if( SCENE_ACTIONS[action.type] ) return FloorPlanDesignerSceneReducer(...arguments);
  if( VERTEX_ACTIONS[action.type] ) return FloorPlanDesignerVerticesReducer(...arguments);

  return state || initialState;
};
