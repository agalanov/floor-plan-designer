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

interface FooterBarProps {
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

const FooterBar: React.FC<FooterBarProps> = ({ width, height, state, ...rest }) => {
  // Извлекаем данные из state
  const scene = state?.get?.('scene');
  const mouse = state?.get?.('mouse');
  const zoom = state?.get?.('zoom');
  const mode = state?.get?.('mode');
  const selectedLayer = scene?.get?.('selectedLayer');
  const layers = scene?.get?.('layers');
  const unit = scene?.get?.('unit');

  const mouseX = mouse?.get?.('x')?.toFixed?.(1) ?? '—';
  const mouseY = mouse?.get?.('y')?.toFixed?.(1) ?? '—';
  const zoomLevel = zoom != null ? `${(zoom * 100).toFixed(0)}%` : '100%';

  // Имя текущего слоя
  let layerName = '—';
  if (selectedLayer && layers) {
    const layer = layers.get(selectedLayer);
    layerName = layer?.get?.('name') ?? selectedLayer;
  }

  // Человекочитаемое название режима
  const modeNames: Record<string, string> = {
    MODE_IDLE: 'Готов',
    MODE_2D_ZOOM_IN: 'Приближение',
    MODE_2D_ZOOM_OUT: 'Отдаление',
    MODE_2D_PAN: 'Панорамирование',
    MODE_DRAWING_LINE: 'Рисование линии',
    MODE_DRAWING_HOLE: 'Рисование проема',
    MODE_DRAWING_ITEM: 'Размещение объекта',
    MODE_DRAGGING_LINE: 'Перемещение линии',
    MODE_DRAGGING_VERTEX: 'Перемещение вершины',
    MODE_DRAGGING_ITEM: 'Перемещение объекта',
    MODE_DRAGGING_HOLE: 'Перемещение проема',
    MODE_ROTATING_ITEM: 'Вращение объекта',
    MODE_WAITING_DRAWING_LINE: 'Ожидание линии',
    MODE_CONFIGURING_PROJECT: 'Настройки проекта',
  };

  const modeName = modeNames[mode] || mode || '—';

  const sectionStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '0 10px',
    height: '100%',
    borderRight: '1px solid #d0d0d0',
    fontSize: 11,
    color: '#666',
    whiteSpace: 'nowrap',
  };

  const labelStyle: React.CSSProperties = {
    color: '#999',
    marginRight: 2,
  };

  const valueStyle: React.CSSProperties = {
    color: '#333',
    fontWeight: 500,
  };

  return (
    <div
      className="layout-footerbar"
      style={{
        width,
        height,
        background: '#f8f8f8',
        borderTop: '1px solid #d0d0d0',
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Режим */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Режим:</span>
        <span style={valueStyle}>{modeName}</span>
      </div>

      {/* Координаты мыши */}
      <div style={sectionStyle}>
        <span style={labelStyle}>X:</span>
        <span style={valueStyle}>{mouseX}</span>
        <span style={{ ...labelStyle, marginLeft: 6 }}>Y:</span>
        <span style={valueStyle}>{mouseY}</span>
      </div>

      {/* Масштаб */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Масштаб:</span>
        <span style={valueStyle}>{zoomLevel}</span>
      </div>

      {/* Единицы измерения */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Ед.:</span>
        <span style={valueStyle}>{unit || 'mm'}</span>
      </div>

      {/* Текущий слой */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Слой:</span>
        <span style={valueStyle}>{layerName}</span>
      </div>

      {/* Распорка */}
      <div style={{ flex: 1 }} />

      {/* Версия / информация */}
      <div style={{ ...sectionStyle, borderRight: 'none', color: '#aaa' }}>
        Floor Plan Designer
      </div>
    </div>
  );
};

export default FooterBar;
