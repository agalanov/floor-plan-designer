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
} from '../../types/Actions';

interface SidebarProps {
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

const Sidebar: React.FC<SidebarProps> = ({ width, height, state, ...rest }) => {
  return (
    <div style={{ width, height, background: '#f0f0f0', borderLeft: '1px solid #ccc' }}>
      Sidebar
    </div>
  );
};

export default Sidebar;
