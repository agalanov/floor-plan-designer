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
  const toolbarW = 48;        // вертикальный тулбар слева
  const sidebarW = 300;       // панель свойств справа
  const footerBarH = 28;      // строка состояния внизу

  const contentW = width - toolbarW - sidebarW;
  const contentH = height - footerBarH;

  return (
    <div
      className="layout-root"
      style={{
        width,
        height,
        display: 'grid',
        gridTemplateColumns: `${toolbarW}px 1fr ${sidebarW}px`,
        gridTemplateRows: `1fr ${footerBarH}px`,
        gridTemplateAreas: `
          "toolbar content sidebar"
          "footer  footer  footer"
        `,
        overflow: 'hidden',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Панель инструментов — слева, вертикальная */}
      <Toolbar width={toolbarW} height={contentH} state={state} {...restProps} />

      {/* Основная область — canvas */}
      <Content width={contentW} height={contentH} state={state} {...restProps} />

      {/* Панель свойств — справа */}
      <Sidebar width={sidebarW} height={contentH} state={state} {...restProps} />

      {/* Строка состояния — внизу на всю ширину */}
      <FooterBar width={width} height={footerBarH} state={state} {...restProps} />
    </div>
  );
};

export default Layout;
