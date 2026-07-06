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

/** Иконки для инструментов (SVG) */
const Icons = {
  select: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
      <path d="M13 13l6 6" />
    </svg>
  ),
  pan: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  ),
  line: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="20" x2="20" y2="4" />
    </svg>
  ),
  wall: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
    </svg>
  ),
  rectangle: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
    </svg>
  ),
  circle: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  door: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <circle cx="16" cy="12" r="1.5" fill="currentColor" />
      <path d="M4 12h8" />
    </svg>
  ),
  window: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="3" y1="12" x2="21" y2="12" />
    </svg>
  ),
  dimension: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="12" x2="20" y2="12" />
      <polyline points="4,8 4,16" />
      <polyline points="20,8 20,16" />
      <polyline points="8,12 12,8 16,12" />
    </svg>
  ),
  text: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="4,7 4,4 20,4 20,7" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="8" y1="20" x2="16" y2="20" />
    </svg>
  ),
  delete: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3,6 5,6 21,6" />
      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  ),
  undo: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="1,4 1,10 7,10" />
      <path d="M3.51 15a9 9 0 102.13-9.36L1 10" />
    </svg>
  ),
  redo: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23,4 23,10 17,10" />
      <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
    </svg>
  ),
  zoomIn: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  zoomOut: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  grid: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <line x1="15" y1="3" x2="15" y2="21" />
    </svg>
  ),
  import: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <polyline points="7,10 12,15 17,10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  export: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <polyline points="17,8 12,3 7,8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
};

interface ToolItem {
  id: string;
  icon: React.ReactNode;
  title: string;
  action?: string;
}

const TOOLS_TOP: ToolItem[] = [
  { id: 'select', icon: Icons.select, title: 'Выделение', action: 'MODE_IDLE' },
  { id: 'pan', icon: Icons.pan, title: 'Панорамирование', action: 'MODE_2D_PAN' },
  { id: 'separator1', icon: null, title: '', action: '' },
  { id: 'line', icon: Icons.line, title: 'Линия', action: 'MODE_DRAWING_LINE' },
  { id: 'wall', icon: Icons.wall, title: 'Стена', action: 'MODE_DRAWING_LINE' },
  { id: 'rectangle', icon: Icons.rectangle, title: 'Прямоугольник', action: 'MODE_DRAWING_LINE' },
  { id: 'circle', icon: Icons.circle, title: 'Окружность', action: 'MODE_DRAWING_LINE' },
  { id: 'separator2', icon: null, title: '', action: '' },
  { id: 'door', icon: Icons.door, title: 'Дверь', action: 'MODE_DRAWING_ITEM' },
  { id: 'window', icon: Icons.window, title: 'Окно', action: 'MODE_DRAWING_ITEM' },
  { id: 'separator3', icon: null, title: '', action: '' },
  { id: 'dimension', icon: Icons.dimension, title: 'Размер', action: 'MODE_DRAWING_LINE' },
  { id: 'text', icon: Icons.text, title: 'Текст', action: 'MODE_DRAWING_ITEM' },
];

const TOOLS_BOTTOM: ToolItem[] = [
  { id: 'undo', icon: Icons.undo, title: 'Отменить' },
  { id: 'redo', icon: Icons.redo, title: 'Повторить' },
  { id: 'separator4', icon: null, title: '', action: '' },
  { id: 'delete', icon: Icons.delete, title: 'Удалить' },
  { id: 'separator5', icon: null, title: '', action: '' },
  { id: 'zoomIn', icon: Icons.zoomIn, title: 'Приблизить' },
  { id: 'zoomOut', icon: Icons.zoomOut, title: 'Отдалить' },
  { id: 'grid', icon: Icons.grid, title: 'Сетка' },
  { id: 'separator6', icon: null, title: '', action: '' },
  { id: 'import', icon: Icons.import, title: 'Импорт PDF' },
  { id: 'export', icon: Icons.export, title: 'Экспорт' },
];

const Toolbar: React.FC<ToolbarProps> = ({ width, height, state, linesActions, projectActions, ...rest }) => {
  const mode = state?.get?.('mode');

  const handleToolClick = (tool: ToolItem) => {
    if (!tool.action) return;
    
    switch (tool.id) {
      case 'select':
        projectActions?.selectToolEdit?.();
        break;
      case 'pan':
        // будет обрабатываться Viewer2d
        break;
      case 'line':
        linesActions?.selectToolDrawingLine?.('line');
        break;
      case 'wall':
        linesActions?.selectToolDrawingLine?.('wall');
        break;
      case 'rectangle':
        linesActions?.selectToolDrawingLine?.('rectangle');
        break;
      default:
        console.log(`Tool selected: ${tool.id} (${tool.action})`);
    }
  };

  const renderTool = (tool: ToolItem) => {
    // Разделитель
    if (!tool.icon) {
      return (
        <div
          key={tool.id}
          className="toolbar-separator"
          style={{
            width: '100%',
            height: 1,
            background: '#d0d0d0',
            margin: '4px 0',
          }}
        />
      );
    }

    const isActive = tool.action && mode === tool.action;

    return (
      <button
        key={tool.id}
        className={`toolbar-btn${isActive ? ' active' : ''}`}
        title={tool.title}
        onClick={() => handleToolClick(tool)}
        style={{
          width: width - 4,
          height: 34,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          borderRadius: 4,
          margin: '1px 2px',
          cursor: 'pointer',
          background: isActive ? '#d0d0ff' : 'transparent',
          color: isActive ? '#0000cc' : '#555',
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.background = '#e8e8e8';
            e.currentTarget.style.color = '#333';
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#555';
          }
        }}
      >
        {tool.icon}
      </button>
    );
  };

  return (
    <div
      className="layout-toolbar"
      style={{
        width,
        height,
        background: '#f5f5f5',
        borderRight: '1px solid #d0d0d0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '4px 0',
        boxSizing: 'border-box',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Верхняя группа — инструменты рисования */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {TOOLS_TOP.map(renderTool)}
      </div>

      {/* Распорка */}
      <div style={{ flex: 1 }} />

      {/* Нижняя группа — действия */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {TOOLS_BOTTOM.map(renderTool)}
      </div>
    </div>
  );
};

export default Toolbar;
