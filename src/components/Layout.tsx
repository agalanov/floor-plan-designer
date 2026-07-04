import React from 'react';
import Content from './Content';
import Toolbar from './Toolbar';
import Sidebar from './sidebar/Sidebar';
import FooterBar from './footerbar/FooterBar';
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

interface LayoutProps {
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

const Layout: React.FC<LayoutProps> = ({ width, height, state, ...restProps }) => {
  const toolbarH = 50;
  const footerBarH = 30;
  const sidebarW = 300;
  const sidebarH = height - toolbarH;

  return (
    <div style={{ display: 'grid', gridTemplateRows: `${toolbarH}px 1fr ${footerBarH}px`, gridTemplateColumns: `1fr ${sidebarW}px`, height: '100%' }}>
      <Toolbar width={width - sidebarW} height={toolbarH} state={state} {...restProps} />
      <Content width={width - sidebarW} height={height - toolbarH - footerBarH} state={state} {...restProps} />
      <FooterBar width={width} height={footerBarH} state={state} {...restProps} />
      <Sidebar width={sidebarW} height={sidebarH} state={state} {...restProps} />
    </div>
  );
};

export default Layout;
