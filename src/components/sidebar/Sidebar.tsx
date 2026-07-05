import React, { useState } from 'react';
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

type TabId = 'properties' | 'layers' | 'catalog' | 'settings';

interface TabInfo {
  id: TabId;
  label: string;
  icon: string;
}

const TABS: TabInfo[] = [
  { id: 'properties', label: 'Свойства', icon: '⚙' },
  { id: 'layers', label: 'Слои', icon: '📑' },
  { id: 'catalog', label: 'Каталог', icon: '📦' },
  { id: 'settings', label: 'Настройки', icon: '🔧' },
];

const Sidebar: React.FC<SidebarProps> = ({ width, height, state, ...rest }) => {
  const [activeTab, setActiveTab] = useState<TabId>('properties');

  const scene = state?.get?.('scene');
  const layers = scene?.get?.('layers');
  const selectedLayer = scene?.get?.('selectedLayer');

  const tabHeaderH = 36;
  const contentH = height - tabHeaderH;

  return (
    <div
      className="layout-sidebar"
      style={{
        width,
        height,
        background: '#fafafa',
        borderLeft: '1px solid #d0d0d0',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Вкладки */}
      <div
        className="sidebar-tabs"
        style={{
          display: 'flex',
          height: tabHeaderH,
          borderBottom: '1px solid #d0d0d0',
          background: '#f0f0f0',
          flexShrink: 0,
        }}
      >
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              className={`sidebar-tab${isActive ? ' active' : ''}`}
              title={tab.label}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                border: 'none',
                borderBottom: isActive ? '2px solid #4a90d9' : '2px solid transparent',
                background: isActive ? '#fafafa' : 'transparent',
                cursor: 'pointer',
                fontSize: 11,
                color: isActive ? '#333' : '#888',
                fontWeight: isActive ? 600 : 400,
                padding: '0 4px',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ fontSize: 14 }}>{tab.icon}</span>
              <span style={{ whiteSpace: 'nowrap' }}>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Контент вкладки */}
      <div
        className="sidebar-content"
        style={{
          flex: 1,
          overflow: 'auto',
          padding: 0,
        }}
      >
        {activeTab === 'properties' && <PropertiesPanel state={state} />}
        {activeTab === 'layers' && <LayersPanel state={state} />}
        {activeTab === 'catalog' && <CatalogPanel state={state} />}
        {activeTab === 'settings' && <SettingsPanel state={state} />}
      </div>
    </div>
  );
};

// ============================================================
// Properties Panel
// ============================================================

const PropertiesPanel: React.FC<{ state: any }> = ({ state }) => {
  const scene = state?.get?.('scene');
  const selectedLayer = scene?.get?.('selectedLayer');
  const layers = scene?.get?.('layers');
  const layer = selectedLayer ? layers?.get?.(selectedLayer) : null;

  // Собираем выбранные элементы
  const selected = layer?.get?.('selected');
  const selectedVertices = selected?.get?.('vertices')?.size ?? 0;
  const selectedLines = selected?.get?.('lines')?.size ?? 0;
  const selectedAreas = selected?.get?.('areas')?.size ?? 0;
  const selectedItems = selected?.get?.('items')?.size ?? 0;
  const totalSelected = selectedVertices + selectedLines + selectedAreas + selectedItems;

  const PropertyRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '4px 12px',
        fontSize: 12,
        borderBottom: '1px solid #eee',
      }}
    >
      <span style={{ color: '#888' }}>{label}</span>
      <span style={{ color: '#333', fontWeight: 500 }}>{value}</span>
    </div>
  );

  const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
    <div
      style={{
        padding: '6px 12px',
        fontSize: 11,
        fontWeight: 600,
        color: '#666',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        background: '#f5f5f5',
        borderBottom: '1px solid #e0e0e0',
        borderTop: '1px solid #e0e0e0',
      }}
    >
      {title}
    </div>
  );

  return (
    <div>
      <SectionHeader title="Выделение" />
      <PropertyRow label="Всего выбрано" value={String(totalSelected)} />
      <PropertyRow label="Вершин" value={String(selectedVertices)} />
      <PropertyRow label="Линий" value={String(selectedLines)} />
      <PropertyRow label="Областей" value={String(selectedAreas)} />
      <PropertyRow label="Объектов" value={String(selectedItems)} />

      <SectionHeader title="Сцена" />
      <PropertyRow label="Единицы" value={scene?.get?.('unit') || 'mm'} />
      <PropertyRow label="Ширина" value={`${scene?.get?.('width') || 0} ${scene?.get?.('unit') || 'mm'}`} />
      <PropertyRow label="Высота" value={`${scene?.get?.('height') || 0} ${scene?.get?.('unit') || 'mm'}`} />
      <PropertyRow label="Слоев" value={String(layers?.size ?? 0)} />
      <PropertyRow label="Групп" value={String(scene?.get?.('groups')?.size ?? 0)} />

      <SectionHeader title="Слой" />
      <PropertyRow label="Имя" value={layer?.get?.('name') || '—'} />
      <PropertyRow label="Видимость" value={layer?.get?.('visible') ? 'Да' : 'Нет'} />
      <PropertyRow label="Прозрачность" value={`${((layer?.get?.('opacity') ?? 1) * 100).toFixed(0)}%`} />
      <PropertyRow label="Высота" value={`${layer?.get?.('altitude') || 0}`} />
    </div>
  );
};

// ============================================================
// Layers Panel
// ============================================================

const LayersPanel: React.FC<{ state: any }> = ({ state }) => {
  const scene = state?.get?.('scene');
  const layers = scene?.get?.('layers');
  const selectedLayer = scene?.get?.('selectedLayer');

  const layerList = layers?.toList?.()?.toArray?.() ?? [];

  return (
    <div>
      <div
        style={{
          padding: '6px 12px',
          fontSize: 11,
          fontWeight: 600,
          color: '#666',
          textTransform: 'uppercase',
          background: '#f5f5f5',
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        Слои ({layerList.length})
      </div>

      {layerList.length === 0 ? (
        <div style={{ padding: 20, textAlign: 'center', color: '#999', fontSize: 12 }}>
          Нет слоев
        </div>
      ) : (
        layerList.map((layer: any) => {
          const id = layer?.get?.('id') ?? '';
          const name = layer?.get?.('name') ?? id;
          const visible = layer?.get?.('visible') ?? true;
          const isSelected = id === selectedLayer;

          return (
            <div
              key={id}
              className={`layer-item${isSelected ? ' selected' : ''}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                fontSize: 12,
                borderBottom: '1px solid #f0f0f0',
                background: isSelected ? '#e8f0fe' : 'transparent',
                cursor: 'pointer',
              }}
            >
              {/* Индикатор видимости */}
              <span
                style={{
                  fontSize: 14,
                  cursor: 'pointer',
                  color: visible ? '#555' : '#ccc',
                }}
                title={visible ? 'Скрыть слой' : 'Показать слой'}
              >
                {visible ? '👁' : '—'}
              </span>

              {/* Имя слоя */}
              <span style={{ flex: 1, color: isSelected ? '#1a73e8' : '#333', fontWeight: isSelected ? 600 : 400 }}>
                {name}
              </span>

              {/* Количество элементов */}
              <span style={{ color: '#999', fontSize: 10 }}>
                V:{layer?.get?.('vertices')?.size ?? 0}
                {' '}L:{layer?.get?.('lines')?.size ?? 0}
                {' '}A:{layer?.get?.('areas')?.size ?? 0}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
};

// ============================================================
// Catalog Panel
// ============================================================

const CatalogPanel: React.FC<{ state: any }> = ({ state }) => {
  const catalog = state?.get?.('catalog');
  const elements = catalog?.get?.('elements');

  const elementList = elements?.toList?.()?.toArray?.() ?? [];

  return (
    <div>
      <div
        style={{
          padding: '6px 12px',
          fontSize: 11,
          fontWeight: 600,
          color: '#666',
          textTransform: 'uppercase',
          background: '#f5f5f5',
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        Каталог элементов
      </div>

      {elementList.length === 0 ? (
        <div style={{ padding: 20, textAlign: 'center', color: '#999', fontSize: 12 }}>
          Каталог пуст
        </div>
      ) : (
        elementList.map((el: any) => {
          const name = el?.get?.('name') ?? '—';
          const prototype = el?.get?.('prototype') ?? '—';

          return (
            <div
              key={name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                fontSize: 12,
                borderBottom: '1px solid #f0f0f0',
                cursor: 'pointer',
              }}
            >
              <span style={{ flex: 1, color: '#333' }}>{name}</span>
              <span style={{ color: '#999', fontSize: 10 }}>{prototype}</span>
            </div>
          );
        })
      )}
    </div>
  );
};

// ============================================================
// Settings Panel
// ============================================================

const SettingsPanel: React.FC<{ state: any }> = ({ state }) => {
  const viewer2D = state?.get?.('viewer2D');
  const snapMask = state?.get?.('snapMask');

  const SettingRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '4px 12px',
        fontSize: 12,
        borderBottom: '1px solid #eee',
      }}
    >
      <span style={{ color: '#888' }}>{label}</span>
      <span style={{ color: '#333', fontWeight: 500 }}>{value}</span>
    </div>
  );

  const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
    <div
      style={{
        padding: '6px 12px',
        fontSize: 11,
        fontWeight: 600,
        color: '#666',
        textTransform: 'uppercase',
        background: '#f5f5f5',
        borderBottom: '1px solid #e0e0e0',
        borderTop: '1px solid #e0e0e0',
      }}
    >
      {title}
    </div>
  );

  return (
    <div>
      <SectionHeader title="Привязка" />
      <SettingRow label="Привязка включена" value={snapMask != null && snapMask > 0 ? 'Да' : 'Нет'} />

      <SectionHeader title="Вид" />
      <SettingRow label="Показать сетку" value={viewer2D?.get?.('showGrid') ? 'Да' : 'Нет'} />
      <SettingRow label="Показать линейки" value={viewer2D?.get?.('showRulers') ? 'Да' : 'Нет'} />
    </div>
  );
};

export default Sidebar;
