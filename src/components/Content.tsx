import React from 'react';
import Viewer2D from './viewer2d/Viewer2d';
import * as constants from '../constants';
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

// Интерфейс для пропсов
interface ContentProps {
  width: number;
  height: number;
  state: any;
  customContents?: { [key: string]: React.ComponentType<{ width: number; height: number; state: any }> };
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

const Content: React.FC<ContentProps> = ({ width, height, state, customContents, projectActions, viewer2dActions, linesActions, holesActions, verticesActions, itemsActions, areaActions, sceneActions, groupsActions, editingActions, catalog, ...rest }) => {
  const mode = state.get('mode');

  const viewerProps = {
    state,
    width,
    height,
    ProjectActions: projectActions,
    Viewer2DActions: viewer2dActions,
    LinesActions: linesActions,
    HolesActions: holesActions,
    VerticesActions: verticesActions,
    ItemsActions: itemsActions,
    AreaActions: areaActions,
    catalog,
    ...rest,
  };

  switch (mode) {
    // 3D режимы пока не реализованы
    // case constants.MODE_3D_VIEW:
    //   return <Viewer3D state={state} width={width} height={height} />;

    // case constants.MODE_3D_FIRST_PERSON:
    //   return <Viewer3DFirstPerson state={state} width={width} height={height} />;

    // Каталог и конфигуратор проекта пока не реализованы
    // case constants.MODE_VIEWING_CATALOG:
    //   return <CatalogList state={state} width={width} height={height} />;

    case constants.MODE_CONFIGURING_PROJECT:
      // Пока возвращаем Viewer2D для конфигуратора
      return <Viewer2D {...viewerProps} />;

    // Все 2D режимы
    case constants.MODE_IDLE:
    case constants.MODE_2D_ZOOM_IN:
    case constants.MODE_2D_ZOOM_OUT:
    case constants.MODE_2D_PAN:
    case constants.MODE_WAITING_DRAWING_LINE:
    case constants.MODE_DRAGGING_LINE:
    case constants.MODE_DRAGGING_VERTEX:
    case constants.MODE_DRAGGING_ITEM:
    case constants.MODE_DRAWING_LINE:
    case constants.MODE_DRAWING_HOLE:
    case constants.MODE_DRAWING_ITEM:
    case constants.MODE_DRAGGING_HOLE:
    case constants.MODE_ROTATING_ITEM:
      return <Viewer2D {...viewerProps} />;

    default:
      if (customContents && mode in customContents) {
        const CustomContent = customContents[mode];
        return <CustomContent width={width} height={height} state={state} />;
      } else {
        // По умолчанию возвращаем Viewer2D
        return <Viewer2D {...viewerProps} />;
      }
  }
};

export default Content;
