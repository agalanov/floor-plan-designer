import React from 'react';
import Viewer2D from './viewer2d/Viewer2d';
import * as constants from '../constants';

// Интерфейс для пропсов
interface ContentProps {
  width: number;
  height: number;
  state: { get: (key: string) => string }; // Уточните тип состояния, если возможно
  customContents: { [key: string]: React.ComponentType<{ width: number; height: number; state: any }> }; // Уточните state
}

const Content: React.FC<ContentProps> = ({ width, height, state, customContents }) => {
  const mode = state.get('mode');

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
      return <Viewer2D state={state} width={width} height={height} />;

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
      return <Viewer2D state={state} width={width} height={height} />;

    default:
      if (customContents && mode in customContents) {
        const CustomContent = customContents[mode];
        return <CustomContent width={width} height={height} state={state} />;
      } else {
        // По умолчанию возвращаем Viewer2D
        return <Viewer2D state={state} width={width} height={height} />;
      }
  }
};

export default Content;
