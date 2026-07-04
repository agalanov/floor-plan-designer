import React from 'react';
import type {
  ProjectActions,
  Viewer2dActions,
  LinesActions,
  HolesActions,
  VerticesActions,
  ItemsActions,
  AreaActions,
  SceneActions,
  GroupsActions,
  EditingActions,
} from '../types/Actions';

interface ToolbarProps {
  width: number;
  height: number;
  state: any;
  projectActions?: ProjectActions;
  viewer2dActions?: Viewer2dActions;
  linesActions?: LinesActions;
  holesActions?: HolesActions;
  verticesActions?: VerticesActions;
  itemsActions?: ItemsActions;
  areaActions?: AreaActions;
  sceneActions?: SceneActions;
  groupsActions?: GroupsActions;
  editingActions?: EditingActions;
  catalog?: any;
}

const Toolbar: React.FC<ToolbarProps> = ({ width, height, state, ...rest }) => {
  return (
    <div style={{ width, height, background: '#e0e0e0', borderBottom: '1px solid #ccc' }}>
      Toolbar
    </div>
  );
};

export default Toolbar;
