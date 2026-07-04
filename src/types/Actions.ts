import {
  // ProjectActions constants
  LOAD_PROJECT,
  NEW_PROJECT,
  SAVE_PROJECT,
  OPEN_CATALOG,
  SELECT_TOOL_EDIT,
  UNSELECT_ALL,
  SET_PROPERTIES,
  SET_ITEMS_ATTRIBUTES,
  SET_LINES_ATTRIBUTES,
  SET_HOLES_ATTRIBUTES,
  REMOVE,
  UNDO,
  ROLLBACK,
  OPEN_PROJECT_CONFIGURATOR,
  SET_PROJECT_PROPERTIES,
  INIT_CATALOG,
  UPDATE_MOUSE_COORDS,
  UPDATE_ZOOM_SCALE,
  TOGGLE_SNAP,
  CHANGE_CATALOG_PAGE,
  GO_BACK_TO_CATALOG_PAGE,
  THROW_ERROR,
  THROW_WARNING,
  COPY_PROPERTIES,
  PASTE_PROPERTIES,
  PUSH_LAST_SELECTED_CATALOG_ELEMENT_TO_HISTORY,
  ALTERATE_STATE,
  SET_MODE,
  ADD_HORIZONTAL_GUIDE,
  ADD_VERTICAL_GUIDE,
  ADD_CIRCULAR_GUIDE,
  REMOVE_HORIZONTAL_GUIDE,
  REMOVE_VERTICAL_GUIDE,
  REMOVE_CIRCULAR_GUIDE,
  // Viewer2dActions constants
  UPDATE_2D_CAMERA,
  SELECT_TOOL_PAN,
  SELECT_TOOL_ZOOM_IN,
  SELECT_TOOL_ZOOM_OUT,
  // LinesActions constants
  SELECT_LINE,
  SELECT_TOOL_DRAWING_LINE,
  BEGIN_DRAWING_LINE,
  UPDATE_DRAWING_LINE,
  END_DRAWING_LINE,
  BEGIN_DRAGGING_LINE,
  UPDATE_DRAGGING_LINE,
  END_DRAGGING_LINE,
  // HolesActions constants
  SELECT_HOLE,
  SELECT_TOOL_DRAWING_HOLE,
  UPDATE_DRAWING_HOLE,
  END_DRAWING_HOLE,
  BEGIN_DRAGGING_HOLE,
  UPDATE_DRAGGING_HOLE,
  END_DRAGGING_HOLE,
  // VerticesActions constants
  BEGIN_DRAGGING_VERTEX,
  UPDATE_DRAGGING_VERTEX,
  END_DRAGGING_VERTEX,
  // ItemsActions constants
  SELECT_ITEM,
  SELECT_TOOL_DRAWING_ITEM,
  UPDATE_DRAWING_ITEM,
  END_DRAWING_ITEM,
  BEGIN_DRAGGING_ITEM,
  UPDATE_DRAGGING_ITEM,
  END_DRAGGING_ITEM,
  BEGIN_ROTATING_ITEM,
  UPDATE_ROTATING_ITEM,
  END_ROTATING_ITEM,
  // AreaActions constants
  SELECT_AREA,
  // SceneActions constants
  ADD_LAYER,
  REMOVE_LAYER,
  SELECT_LAYER,
  SET_LAYER_PROPERTIES,
  // GroupsActions constants
  GROUP_ACTIONS,
} from './Constants';

// ============================================================
// ProjectActions
// ============================================================

export interface ProjectActions {
  loadProject: (sceneJSON: string) => void;
  newProject: () => void;
  saveProject: () => void;
  openCatalog: () => void;
  changeCatalogPage: (newPage: number, oldPage: number) => void;
  goBackToCatalogPage: (newPage: number) => void;
  selectToolEdit: () => void;
  unselectAll: () => void;
  setProperties: (properties: Record<string, any>) => void;
  setItemsAttributes: (itemsAttributes: { rotation: number }) => void;
  setLinesAttributes: (linesAttributes: { vertexOne: { x: number; y: number }; vertexTwo: { x: number; y: number } }) => void;
  setHolesAttributes: (holesAttributes: { offset: number }) => void;
  remove: () => void;
  undo: () => void;
  rollback: () => void;
  openProjectConfigurator: () => void;
  setProjectProperties: (properties: Record<string, any>) => void;
  initCatalog: (catalog: Record<string, any>) => void;
  updateMouseCoord: (coords: { x: number; y: number }) => void;
  updateZoomScale: (scale: number) => void;
  toggleSnap: (mask: boolean) => void;
  throwError: (error: string) => void;
  throwWarning: (warning: string) => void;
  copyProperties: (properties: Record<string, any>) => void;
  pasteProperties: () => void;
  pushLastSelectedCatalogElementToHistory: (element: any) => void;
  setAlterateState: () => void;
  setMode: (mode: string) => void;
  addHorizontalGuide: (coordinate: number) => void;
  addVerticalGuide: (coordinate: number) => void;
  addCircularGuide: (x: number, y: number, radius: number) => void;
  removeHorizontalGuide: (guideID: string) => void;
  removeVerticalGuide: (guideID: string) => void;
  removeCircularGuide: (guideID: string) => void;
}

// ============================================================
// Viewer2dActions
// ============================================================

export interface Viewer2dActions {
  updateCameraView: (value: any) => void;
  selectToolPan: () => void;
  selectToolZoomIn: () => void;
  selectToolZoomOut: () => void;
}

// ============================================================
// LinesActions
// ============================================================

export interface LinesActions {
  selectLine: (layerID: string, lineID: string) => void;
  selectToolDrawingLine: (sceneComponentType: string) => void;
  beginDrawingLine: (layerID: string, x: number, y: number, snapMask: any) => void;
  updateDrawingLine: (x: number, y: number, snapMask: any) => void;
  endDrawingLine: (x: number, y: number, snapMask: any) => void;
  beginDraggingLine: (layerID: string, lineID: string, x: number, y: number, snapMask: any) => void;
  updateDraggingLine: (x: number, y: number, snapMask: any) => void;
  endDraggingLine: (x: number, y: number, snapMask: any) => void;
}

// ============================================================
// HolesActions
// ============================================================

export interface HolesActions {
  selectHole: (layerID: string, holeID: string) => void;
  selectToolDrawingHole: (sceneComponentType: string) => void;
  updateDrawingHole: (layerID: string, x: number, y: number) => void;
  endDrawingHole: (layerID: string, x: number, y: number) => void;
  beginDraggingHole: (layerID: string, holeID: string, x: number, y: number) => void;
  updateDraggingHole: (x: number, y: number) => void;
  endDraggingHole: (x: number, y: number) => void;
}

// ============================================================
// VerticesActions
// ============================================================

export interface VerticesActions {
  beginDraggingVertex: (layerID: string, vertexID: string, x: number, y: number, snapMask: number) => void;
  updateDraggingVertex: (x: number, y: number, snapMask: number) => void;
  endDraggingVertex: (x: number, y: number, snapMask: number) => void;
}

// ============================================================
// ItemsActions
// ============================================================

export interface ItemsActions {
  selectItem: (layerID: string, itemID: string) => void;
  selectToolDrawingItem: (sceneComponentType: string) => void;
  updateDrawingItem: (layerID: string, x: number, y: number) => void;
  endDrawingItem: (layerID: string, x: number, y: number) => void;
  beginDraggingItem: (layerID: string, itemID: string, x: number, y: number) => void;
  updateDraggingItem: (x: number, y: number) => void;
  endDraggingItem: (x: number, y: number) => void;
  beginRotatingItem: (layerID: string, itemID: string, x: number, y: number) => void;
  updateRotatingItem: (x: number, y: number) => void;
  endRotatingItem: (x: number, y: number) => void;
}

// ============================================================
// AreaActions
// ============================================================

export interface AreaActions {
  selectArea: (layerID: string, areaID: string) => void;
}

// ============================================================
// SceneActions
// ============================================================

export interface SceneActions {
  selectLayer: (layerID: string) => void;
  addLayer: (name: string, altitude: number) => void;
  setLayerProperties: (layerID: string, properties: Record<string, any>) => void;
  removeLayer: (layerID: string) => void;
}

// ============================================================
// GroupsActions
// ============================================================

export interface GroupsActions {
  addGroup: () => void;
  addGroupFromSelected: () => void;
  selectGroup: (groupID: string) => void;
  unselectGroup: (groupID: string) => void;
  addToGroup: (groupID: string, layerID: string, elementPrototype: string, elementID: string) => void;
  removeFromGroup: (groupID: string, layerID: string, elementPrototype: string, elementID: string) => void;
  setGroupAttributes: (groupID: string, attributes: Record<string, any>) => void;
  setGroupProperties: (groupID: string, properties: Record<string, any>) => void;
  setGroupBarycenter: (groupID: string, barycenter: { x: number; y: number }) => void;
  removeGroup: (groupID: string) => void;
  removeGroupAndDeleteElements: (groupID: string) => void;
  groupTranslate: (groupID: string, x: number, y: number) => void;
  groupRotate: (groupID: string, rotation: number) => void;
}

// ============================================================
// EditingActions
// ============================================================

export interface EditingActions {
  selectToolEdit: () => void;
}

// ============================================================
// Общий интерфейс для всех Action-пропсов, передаваемых в компоненты
// ============================================================

export interface AllActions {
  projectActions: ProjectActions;
  viewer2dActions: Viewer2dActions;
  linesActions: LinesActions;
  holesActions: HolesActions;
  verticesActions: VerticesActions;
  itemsActions: ItemsActions;
  areaActions: AreaActions;
  sceneActions: SceneActions;
  groupsActions: GroupsActions;
  editingActions: EditingActions;
}