import { Record, List, Map, fromJS } from 'immutable';
import { MODE_IDLE } from './types/Constants';
import { SNAP_MASK } from './utils/snap';

// Define interfaces to describe the structure of input data
interface GridProperties {
  step: number;
  colors: string[];
}

interface ElementProperties {
  [key: string]: any;
}

interface JsonLayer {
  id?: string;
  altitude?: number;
  order?: number;
  opacity?: number;
  name?: string;
  visible?: boolean;
  vertices?: Map<string, Vertex>;
  lines?: Map<string, Line>;
  holes?: Map<string, Hole>;
  areas?: Map<string, Area>;
  items?: Map<string, Item>;
  selected?: ElementsSet;
}

interface JsonScene {
  unit?: string;
  layers?: Map<string, JsonLayer>;
  grids?: Map<string, Grid>;
  selectedLayer?: string | null;
  groups?: Map<string, Group>;
  width?: number;
  height?: number;
  meta?: Map<string, any>;
  guides?: Map<string, any>;
}

export interface ITextureInfo {
  uri: string;
  lengthRepeatScale: number;
  heightRepeatScale: number;
  normal?: {
    uri: string;
    normalScaleX: number;
    normalScaleY: number;
    lengthRepeatScale: number;
    heightRepeatScale: number;
  };
}

export interface ITexture {
  [key: string]: ITextureInfo | undefined;
}

export interface IElement {
  vertices: string[]; // ID ссылок на вершины
  properties: Map<string, any>; // Свойства элемента
  holes: string[]; // ID дыр
  selected: boolean;
}

type MapList<T> = Map<string, T>;

const safeLoadMapList = <T>(
  mapList: Map<string, any> | undefined,
  Model: new (data: any) => T,
  defaultMap?: MapList<T>
): MapList<T> => {
  return mapList
    ? Map(mapList).map(item => new Model(item)).toMap()
    : (defaultMap || Map());
};

export class Grid extends Record({
  id: '',
  type: '',
  properties: Map<string, any>()
}) {
  constructor(json: { id?: string; type?: string; properties?: GridProperties } = {}) {
    super({
      ...json,
      properties: fromJS(json.properties ?? {})
    });
  }
}

export const DefaultGrids = Map<string, Grid>({
  'h1': new Grid({
    id: 'h1',
    type: 'horizontal-streak',
    properties: {
      step: 20,
      colors: ['#808080', '#ddd', '#ddd', '#ddd', '#ddd']
    }
  }),
  'v1': new Grid({
    id: 'v1',
    type: 'vertical-streak',
    properties: {
      step: 20,
      colors: ['#808080', '#ddd', '#ddd', '#ddd', '#ddd']
    }
  })
});

// Define other classes with strict types...

export class ElementsSet extends Record({
  vertices: List<Vertex>(),
  lines: List<Line>(),
  holes: List<Hole>(),
  areas: List<Area>(),
  items: List<Item>(),
}) {
  constructor(json: { vertices?: any[]; lines?: any[]; holes?: any[]; areas?: any[]; items?: any[] } = {}) {
    super({
      vertices: List(json.vertices || []),
      lines: List(json.lines || []),
      holes: List(json.holes || []),
      areas: List(json.areas || []),
      items: List(json.items || [])
    });
  }
}

interface ISharedAttributes {
  id: string;
  type: string;
  prototype: string;
  name: string;
  misc: Map<any, any>;
  selected: boolean;
  properties: Map<any, any>;
  visible: boolean;
}

interface IVertexProps extends ISharedAttributes {
  x: number;
  y: number;
  lines: List<string>;
  areas: List<string>;
}

const defaultSharedAttributes: ISharedAttributes = {
  id: '',
  type: '',
  prototype: '',
  name: '',
  misc: Map(),
  selected: false,
  properties: Map(),
  visible: true
};

export class Vertex extends Record<IVertexProps>( {
  ...defaultSharedAttributes,
  x: -1,
  y: -1,
  lines: List<string>(),
  areas: List<string>()
}, 'Vertex') {

  constructor(json: { id?: string; x?: number; y?: number; lines?: string[]; areas?: string[] } = {}) {
    super({
      ...json,
      lines: List(json.lines || []),
      areas: List(json.areas || [])
    });
  }
}

// The same approach will be used for all other classes (Line, Hole, Area, Item, Layer, Group, Scene, CatalogElement, Catalog, HistoryStructure, State)

export class Line extends Record({
  ...defaultSharedAttributes,
  prototype: 'lines',
  vertices: List<string>(),
  holes: List<string>()
}) {
  constructor(json: { vertices?: string[]; holes?: string[]; properties?: any } = {}) {
    super({
      ...json,
      properties: fromJS(json.properties ?? {}),
      vertices: List(json.vertices ?? []),
      holes: List(json.holes || []),
    });
  }
}

interface SharedAttributes {
  id: string;
  type: string;
  prototype: string;
  name: string;
  misc: Map<string, any>;
  selected: boolean;
  properties: Map<string, any>;
  visible: boolean;
}

export class Hole extends Record({
  ...defaultSharedAttributes,
  prototype: 'holes',
  offset: -1,
  line: '',
}, 'Hole') {
  constructor(json: Partial<SharedAttributes>) {
    super({
      ...json,
      properties: fromJS(json.properties || {})
    });
  }
}

interface IArea extends ISharedAttributes {
  vertices: List<Vertex>;
  holes: List<Hole>;
}

const AreaRecord = Record<IArea>({
  ...defaultSharedAttributes,
  prototype: 'areas',
  vertices: List(),
  holes: List(),
});

export class Area extends AreaRecord {
  constructor(json: any = {}) {
    super({
      ...json,
      properties: fromJS(json.properties || {}),
      vertices: List(json.vertices || []),
      holes: List(json.holes || [])
    });
  }

  get selected(): boolean {
    return this.get('selected');
  }

  set selected(value: boolean) {
    this.set('selected', value);
  }
}

export class Item extends Record({
  ...defaultSharedAttributes,
  prototype: 'items',
  x: 0,
  y: 0,
  rotation: 0,
}, 'Item') {
  constructor(json: any = {}) {
    super({
      ...json,
      properties: fromJS(json.properties || {})
    });
  }
}

export class Layer extends Record({
  id: '',
  altitude: 0,
  order: 0,
  opacity: 1,
  name: '',
  visible: true,
  vertices: Map<string, Vertex>(),
  lines: Map<string, Line>(),
  holes: Map<string, Hole>(),
  areas: Map<string, Area>(),
  items: Map<string, Item>(),
  selected: new ElementsSet(),
}, 'Layer') {
  constructor(json: any = {}) {
    super({
      ...json,
      vertices: safeLoadMapList(json.vertices, Vertex),
      lines: safeLoadMapList(json.lines, Line),
      holes: safeLoadMapList(json.holes, Hole),
      areas: safeLoadMapList(json.areas, Area),
      items: safeLoadMapList(json.items, Item),
      selected: new ElementsSet(json.selected)
    });
  }
}

export class Group extends Record({
  ...defaultSharedAttributes,
  prototype: 'groups',
  x: 0,
  y: 0,
  rotation: 0,
  elements: Map(),
}, 'Group') {
  constructor(json: any = {}) {
    super({
      ...json,
      properties: fromJS(json.properties || {}),
      elements: fromJS(json.elements || {})
    });
  }
}

export const DefaultLayers: MapList<Layer> = Map<string, Layer>({
  'layer-1': new Layer({id: 'layer-1', name: 'default'})
});



// Finally, ensure every class is fully typed and working correctly with the updated versions. 
export class Scene extends Record({
  unit: 'cm',
  layers: Map<string, Layer>(),
  grids: Map<string, Grid>(),
  selectedLayer: null as string | null,
  groups: Map<string, Group>(),
  width: 3000,
  height: 2000,
  meta: Map<string, any>(),
  guides: Map<string, any>()
}) {
  constructor(json: JsonScene = {}) {
    let layers = safeLoadMapList(json.layers, Layer, DefaultLayers);
    super({
      ...json,
      grids: safeLoadMapList(json.grids, Grid, DefaultGrids),
      layers,
      selectedLayer: layers.first()?.id ?? null,
      groups: safeLoadMapList(json.groups, Group),
      meta: json.meta ? fromJS(json.meta) : Map(),
      guides: json.guides ? fromJS(json.guides) : Map({
        horizontal: Map(),
        vertical: Map(),
        circular: Map()
      })
    });
  }
}

export class CatalogElement extends Record({
  name: '',
  prototype: '',
  info: Map(),
  properties: Map(),
}, 'CatalogElement') {
  constructor(json: any = {}) {
    super({
      ...json,
      info: fromJS(json.info),
      properties: fromJS(json.properties)
    });
  }
}

export class Catalog extends Record({
  ready: false,
  page: 'root',
  path: List(),
  elements: Map(),
}, 'Catalog') {
  constructor(json: any = {}) {
    let elements = safeLoadMapList(json.elements, CatalogElement);
    super({
      elements,
      ready: !elements.isEmpty()
    });
  }

  factoryElement(type: string, options?: any, initialProperties?: Map<string, any>) {
    if (!this.elements.has(type)) {
      let catList = this.elements.map((element: any) => element.name).toArray();
      throw new Error(`Element ${type} does not exist in catalog ${catList}`);
    }

    let element: any = this.elements.get(type);
    let properties = element.properties.map((value: any, key: any) => initialProperties && initialProperties.has(key) ? initialProperties.get(key) : value.get('defaultValue'));

    switch (element.prototype) {
      case 'lines':
        return new Line(options).merge({ properties });

      case 'holes':
        return new Hole(options).merge({ properties });

      case 'areas':
        return new Area(options).merge({ properties });

      case 'items':
        return new Item(options).merge({ properties });

      default:
        throw new Error('prototype not valid');
    }
  }
}

export class HistoryStructure extends Record({
  list: List(),
  first: null,
  last: null
}, 'HistoryStructure' ){
  constructor(json: any = {}) {
    super({
      list: fromJS(json.list || []),
      first: new Scene(json.scene),
      last: new Scene(json.last || json.scene)
    });
  }
}

export class State extends Record({
  mode: MODE_IDLE,
  scene: new Scene(),
  sceneHistory: new HistoryStructure(),
  catalog: new Catalog(),
  viewer2D: Map<string, any>(),
  mouse: Map({ x: 0, y: 0 }),
  zoom: 0,
  snapMask: SNAP_MASK,
  snapElements: List<string>(),
  activeSnapElement: null,
  drawingSupport: Map(),
  draggingSupport: Map(),
  rotatingSupport: Map(),
  errors: List<string>(),
  warnings: List<string>(),
  clipboardProperties: Map(),
  selectedElementsHistory: List(),
  misc: Map(),
  alterate: false
}) {
  constructor(json: any = {}) {
    super({
      ...json,
      scene: new Scene(json.scene),
      sceneHistory: new HistoryStructure(json),
      catalog: new Catalog(json.catalog || {}),
      viewer2D: Map(json.viewer2D || {}),
      drawingSupport: Map(json.drawingSupport || {}),
      draggingSupport: Map(json.draggingSupport || {}),
      rotatingSupport: Map(json.rotatingSupport || {}),
      misc: json.misc ? fromJS(json.misc) : Map()
    });
  }
}
