import {
  NEW_PROJECT,
  LOAD_PROJECT,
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
  REMOVE_CIRCULAR_GUIDE
} from '../types/Constants';

// Типы для передаваемых данных
interface Coords {
  x: number;
  y: number;
}

interface Properties {
  [key: string]: any; // здесь можно более точно указать типы
}

interface Catalog {
  [key: string]: any; // например, здесь можно указать точные поля
}

interface ItemsAttributes {
  rotation: number;
  // добавьте другие необходимые поля
}

interface LinesAttributes {
  vertexOne: Coords;
  vertexTwo: Coords;
  // добавьте другие необходимые поля
}

interface HolesAttributes {
  offset: number;
  // добавьте другие необходимые поля
}

// Действия
export function loadProject(sceneJSON: string) {
  return {
    type: LOAD_PROJECT,
    sceneJSON
  };
}

export function newProject() {
  return {
    type: NEW_PROJECT
  };
}

export function saveProject() {
  return {
    type: SAVE_PROJECT
  };
}

export function openCatalog() {
  return {
    type: OPEN_CATALOG
  };
}

export function changeCatalogPage(newPage: number, oldPage: number) {
  return {
    type: CHANGE_CATALOG_PAGE,
    newPage,
    oldPage
  };
}

export function goBackToCatalogPage(newPage: number) {
  return {
    type: GO_BACK_TO_CATALOG_PAGE,
    newPage
  };
}

export function selectToolEdit() {
  return {
    type: SELECT_TOOL_EDIT
  };
}

export function unselectAll() {
  return {
    type: UNSELECT_ALL
  };
}

export function setProperties(properties: Properties) {
  return {
    type: SET_PROPERTIES,
    properties
  };
}

export function setItemsAttributes(itemsAttributes: ItemsAttributes) {
  itemsAttributes.rotation = parseFloat(itemsAttributes.rotation.toString());

  return {
    type: SET_ITEMS_ATTRIBUTES,
    itemsAttributes
  };
}

export function setLinesAttributes(linesAttributes: LinesAttributes) {
  linesAttributes.vertexOne.x = parseFloat(linesAttributes.vertexOne.x.toString());
  linesAttributes.vertexOne.y = parseFloat(linesAttributes.vertexOne.y.toString());
  linesAttributes.vertexTwo.x = parseFloat(linesAttributes.vertexTwo.x.toString());
  linesAttributes.vertexTwo.y = parseFloat(linesAttributes.vertexTwo.y.toString());

  return {
    type: SET_LINES_ATTRIBUTES,
    linesAttributes
  };
}

export function setHolesAttributes(holesAttributes: HolesAttributes) {
  holesAttributes.offset = parseFloat(holesAttributes.offset.toString());

  return {
    type: SET_HOLES_ATTRIBUTES,
    holesAttributes
  };
}

export function remove() {
  return {
    type: REMOVE
  };
}

export function undo() {
  return {
    type: UNDO
  };
}

export function rollback() {
  return {
    type: ROLLBACK
  };
}

export function openProjectConfigurator() {
  return {
    type: OPEN_PROJECT_CONFIGURATOR
  };
}

export function setProjectProperties(properties: Properties) {
  return {
    type: SET_PROJECT_PROPERTIES,
    properties
  };
}

export function initCatalog(catalog: Catalog) {
  return {
    type: INIT_CATALOG,
    catalog
  };
}

export function updateMouseCoord(coords: Coords = { x: 0, y: 0 }) {
  return {
    type: UPDATE_MOUSE_COORDS,
    coords
  };
}

export function updateZoomScale(scale: number) {
  return {
    type: UPDATE_ZOOM_SCALE,
    scale
  };
}

export function toggleSnap(mask: boolean) {
  return {
    type: TOGGLE_SNAP,
    mask
  };
}

export function throwError(error: string) {
  return {
    type: THROW_ERROR,
    error
  };
}

export function throwWarning(warning: string) {
  return {
    type: THROW_WARNING,
    warning
  };
}

export function copyProperties(properties: Properties) {
  return {
    type: COPY_PROPERTIES,
    properties
  };
}

export function pasteProperties() {
  return {
    type: PASTE_PROPERTIES
  };
}

export function pushLastSelectedCatalogElementToHistory(element: any) {
  return {
    type: PUSH_LAST_SELECTED_CATALOG_ELEMENT_TO_HISTORY,
    element
  };
}

export function setAlterateState() {
  return {
    type: ALTERATE_STATE
  };
}

export function setMode(mode: string) {
  return {
    type: SET_MODE,
    mode
  };
}

export function addHorizontalGuide(coordinate: number) {
  return {
    type: ADD_HORIZONTAL_GUIDE,
    coordinate
  };
}

export function addVerticalGuide(coordinate: number) {
  return {
    type: ADD_VERTICAL_GUIDE,
    coordinate
  };
}

export function addCircularGuide(x: number, y: number, radius: number) {
  return {
    type: ADD_CIRCULAR_GUIDE,
    x,
    y,
    radius
  };
}

export function removeHorizontalGuide(guideID: string) {
  return {
    type: REMOVE_HORIZONTAL_GUIDE,
    guideID
  };
}

export function removeVerticalGuide(guideID: string) {
  return {
    type: REMOVE_VERTICAL_GUIDE,
    guideID
  };
}

export function removeCircularGuide(guideID: string) {
  return {
    type: REMOVE_CIRCULAR_GUIDE,
    guideID
  };
}
