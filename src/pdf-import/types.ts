// ============================================================
// Core types for standardized_2d_model.json
// Полная спецификация типов для цифровой модели здания из PDF
// ============================================================

/** Единицы измерения */
export type Unit = 'mm' | 'cm' | 'm' | 'in' | 'ft';

/** Точка в 2D-пространстве */
export interface Point2D {
  x: number;
  y: number;
}

/** Ограничивающая рамка */
export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Матрица трансформации (2D аффинная) */
export interface TransformMatrix {
  a: number; // scaleX
  b: number; // skewX
  c: number; // skewY
  d: number; // scaleY
  e: number; // translateX
  f: number; // translateY
}

/** Уровень уверенности распознавания */
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unknown';

/** Статус ошибки */
export interface ProcessingError {
  code: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  elementId?: string;
  pageNumber?: number;
  drawingIndex?: number;
}

// ============================================================
// Геометрические примитивы
// ============================================================

/** Тип геометрического примитива */
export type GeometryType =
  | 'line'
  | 'polyline'
  | 'polygon'
  | 'rectangle'
  | 'circle'
  | 'arc'
  | 'ellipse'
  | 'bezier'
  | 'spline'
  | 'text'
  | 'dimension_line'
  | 'hatch'
  | 'image'
  | 'unknown';

/** Базовый геометрический элемент */
export interface GeometryElement {
  id: string;
  type: GeometryType;
  layer: string;
  color?: string;
  strokeWidth?: number;
  strokeStyle?: 'solid' | 'dashed' | 'dotted' | 'dashdot';
  transform?: TransformMatrix;
  confidence: ConfidenceLevel;
  metadata?: Record<string, unknown>;
}

/** Линия */
export interface LineGeometry extends GeometryElement {
  type: 'line';
  start: Point2D;
  end: Point2D;
}

/** Полилиния */
export interface PolylineGeometry extends GeometryElement {
  type: 'polyline';
  points: Point2D[];
  closed: boolean;
}

/** Полигон (замкнутая область) */
export interface PolygonGeometry extends GeometryElement {
  type: 'polygon';
  points: Point2D[];
}

/** Прямоугольник */
export interface RectangleGeometry extends GeometryElement {
  type: 'rectangle';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
}

/** Окружность */
export interface CircleGeometry extends GeometryElement {
  type: 'circle';
  center: Point2D;
  radius: number;
}

/** Дуга */
export interface ArcGeometry extends GeometryElement {
  type: 'arc';
  center: Point2D;
  radius: number;
  startAngle: number;
  endAngle: number;
  counterclockwise: boolean;
}

/** Эллипс */
export interface EllipseGeometry extends GeometryElement {
  type: 'ellipse';
  center: Point2D;
  radiusX: number;
  radiusY: number;
  rotation?: number;
}

/** Кривая Безье */
export interface BezierGeometry extends GeometryElement {
  type: 'bezier';
  points: Point2D[]; // [start, cp1, cp2, end, ...]
}

/** Сплайн */
export interface SplineGeometry extends GeometryElement {
  type: 'spline';
  points: Point2D[];
  degree: number;
  knots?: number[];
}

/** Текстовая подпись */
export interface TextGeometry extends GeometryElement {
  type: 'text';
  text: string;
  position: Point2D;
  fontSize: number;
  fontFamily?: string;
  rotation?: number;
  horizontalAlignment?: 'left' | 'center' | 'right';
  verticalAlignment?: 'top' | 'middle' | 'bottom';
}

/** Штриховка */
export interface HatchGeometry extends GeometryElement {
  type: 'hatch';
  boundary: Point2D[];
  pattern?: string;
  angle?: number;
  scale?: number;
}

/** Растровое изображение (для сканов) */
export interface ImageGeometry extends GeometryElement {
  type: 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  imageData?: string; // base64
  imageUrl?: string;
  dpi?: number;
}

// ============================================================
// Семантические элементы чертежа
// ============================================================

/** Тип стены */
export type WallType = 'exterior' | 'interior' | 'curtain' | 'foundation' | 'retaining' | 'unknown';

/** Стена */
export interface Wall {
  id: string;
  type: WallType;
  geometry: PolylineGeometry | LineGeometry;
  thickness: number;
  height?: number;
  length: number;
  startPoint: Point2D;
  endPoint: Point2D;
  layer: string;
  connectedWalls: string[]; // IDs связанных стен
  openings: string[]; // IDs проемов в этой стене
  confidence: ConfidenceLevel;
  metadata?: Record<string, unknown>;
}

/** Тип проема */
export type OpeningType = 'window' | 'door' | 'arch' | 'passage' | 'ventilation' | 'unknown';

/** Проем (окно/дверь) */
export interface Opening {
  id: string;
  type: OpeningType;
  wallId: string;
  geometry: RectangleGeometry;
  width: number;
  height?: number;
  sillHeight?: number; // высота подоконника
  positionAlongWall: number; // позиция вдоль стены (0-1)
  swingDirection?: 'left' | 'right' | 'inward' | 'outward';
  leafCount?: number; // количество створок
  confidence: ConfidenceLevel;
  metadata?: Record<string, unknown>;
}

/** Тип помещения */
export type RoomType =
  | 'living_room'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'toilet'
  | 'hallway'
  | 'corridor'
  | 'staircase'
  | 'balcony'
  | 'storage'
  | 'technical'
  | 'garage'
  | 'office'
  | 'conference'
  | 'unknown';

/** Помещение */
export interface Room {
  id: string;
  name: string;
  type: RoomType;
  geometry: PolygonGeometry;
  area: number;
  perimeter: number;
  level: number; // этаж
  walls: string[]; // IDs стен, ограничивающих помещение
  openings: string[]; // IDs проемов в помещении
  label?: TextGeometry;
  confidence: ConfidenceLevel;
  metadata?: Record<string, unknown>;
}

/** Ось */
export interface GridAxis {
  id: string;
  label: string;
  type: 'horizontal' | 'vertical';
  geometry: LineGeometry;
  position: number; // координата по оси
  labelPosition: Point2D;
  confidence: ConfidenceLevel;
}

/** Размерная линия */
export interface DimensionLine {
  id: string;
  geometry: LineGeometry;
  value: number;
  unit: Unit;
  textGeometry?: TextGeometry;
  extensionLines: LineGeometry[]; // выносные линии
  direction: 'horizontal' | 'vertical' | 'angled';
  referenceElements: string[]; // IDs элементов, к которым относится размер
  confidence: ConfidenceLevel;
}

/** Тип маркера высоты */
export type ElevationType = 'absolute' | 'relative' | 'floor' | 'ceiling';

/** Маркер высоты/отметки */
export interface ElevationMarker {
  id: string;
  value: number;
  unit: Unit;
  type: ElevationType;
  geometry: TextGeometry;
  position: Point2D;
  referencePoint?: Point2D;
  confidence: ConfidenceLevel;
}

/** Аннотация/выноска */
export interface Annotation {
  id: string;
  text: string;
  geometry: TextGeometry;
  leaderLine?: PolylineGeometry; // линия-выноска
  targetElement?: string; // ID целевого элемента
  confidence: ConfidenceLevel;
}

/** Таблица (спецификация, экспликация) */
export interface Table {
  id: string;
  geometry: RectangleGeometry;
  rows: number;
  columns: number;
  cells: TableCell[][];
  confidence: ConfidenceLevel;
}

/** Ячейка таблицы */
export interface TableCell {
  text: string;
  geometry: RectangleGeometry;
  row: number;
  column: number;
  rowSpan?: number;
  colSpan?: number;
}

// ============================================================
// Структура чертежа
// ============================================================

/** Тип чертежа */
export type DrawingType =
  | 'floor_plan'       // план этажа
  | 'foundation'       // фундамент
  | 'roof'             // кровля
  | 'section'          // разрез
  | 'elevation'        // фасад
  | 'detail'           // узел/деталь
  | 'general_plan'     // генплан
  | 'unknown';

/** Масштаб чертежа */
export interface Scale {
  numerator: number;
  denominator: number;
  unit: Unit;
  /** Вычисленный коэффициент: 1 мм на чертеже = X мм в реальности */
  factor: number;
  confidence: ConfidenceLevel;
}

/** Отдельный чертеж на странице */
export interface Drawing {
  index: number;
  type: DrawingType;
  label?: string;
  boundingBox: BoundingBox;
  scale: Scale;
  /** Поворот чертежа на странице */
  rotation?: number;
  /** Смещение чертежа относительно страницы */
  offset: Point2D;
  // Геометрические примитивы
  geometry: GeometryElement[];
  // Семантические элементы
  walls: Wall[];
  openings: Opening[];
  rooms: Room[];
  axes: GridAxis[];
  dimensions: DimensionLine[];
  elevations: ElevationMarker[];
  annotations: Annotation[];
  tables: Table[];
  // Слои
  layers: LayerInfo[];
  // Метаданные
  confidence: ConfidenceLevel;
  errors: ProcessingError[];
}

/** Информация о слое */
export interface LayerInfo {
  id: string;
  name: string;
  color?: string;
  visible: boolean;
  locked: boolean;
  order: number;
}

// ============================================================
// Страница PDF
// ============================================================

/** Тип содержимого страницы */
export type PageContentType = 'vector' | 'raster' | 'mixed' | 'unknown';

/** Страница PDF */
export interface PdfPage {
  pageNumber: number;
  width: number;   // в пунктах (points)
  height: number;  // в пунктах (points)
  contentType: PageContentType;
  dpi?: number;
  drawings: Drawing[];
  rawGeometry?: GeometryElement[];
  errors: ProcessingError[];
}

// ============================================================
// Корневая структура standardized_2d_model.json
// ============================================================

/** Метаданные документа */
export interface DocumentMetadata {
  sourceFile: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  processedAt: string; // ISO datetime
  processingTime: number; // ms
  pdfVersion?: string;
  creator?: string;
  producer?: string;
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
}

/** Версия схемы */
export interface SchemaVersion {
  major: number;
  minor: number;
  patch: number;
}

/** Корневой объект standardized_2d_model.json */
export interface Standardized2DModel {
  schemaVersion: SchemaVersion;
  metadata: DocumentMetadata;
  unit: Unit;
  pages: PdfPage[];
  globalErrors: ProcessingError[];
  /** Общий уровень уверенности по всему документу */
  overallConfidence: ConfidenceLevel;
  /** Связи между чертежами (например, какие этажи на каких страницах) */
  crossReferences?: CrossReference[];
}

/** Связь между чертежами */
export interface CrossReference {
  sourceDrawing: { pageIndex: number; drawingIndex: number };
  targetDrawing: { pageIndex: number; drawingIndex: number };
  relationType: 'same_building' | 'adjacent_floor' | 'section_reference' | 'detail_reference';
  description?: string;
}

// ============================================================
// Вспомогательные типы для экспорта
// ============================================================

/** Параметры экспорта в SVG */
export interface SvgExportOptions {
  scale?: number;
  unit?: Unit;
  showDimensions?: boolean;
  showLabels?: boolean;
  showAxes?: boolean;
  layerFilter?: string[];
  colorTheme?: 'light' | 'dark' | 'architectural';
  pageIndex?: number;
  drawingIndex?: number;
}

/** Параметры экспорта в DXF */
export interface DxfExportOptions {
  unit?: Unit;
  version?: 'R12' | 'R14' | 'R2000' | 'R2004' | 'R2007' | 'R2010' | 'R2013' | 'R2018';
  layerFilter?: string[];
  pageIndex?: number;
  drawingIndex?: number;
}

/** Параметры импорта PDF */
export interface PdfImportOptions {
  /** DPI для растровых страниц (по умолчанию 300) */
  rasterDpi?: number;
  /** Минимальная уверенность для включения элементов */
  minConfidence?: ConfidenceLevel;
  /** Автоматическое определение масштаба */
  autoScale?: boolean;
  /** Ручное указание масштаба */
  manualScale?: Scale;
  /** Разделять страницу на отдельные чертежи */
  splitDrawings?: boolean;
  /** Распознавать семантику (стены, окна и т.д.) */
  recognizeSemantics?: boolean;
  /** Язык для распознавания текста (OCR) */
  ocrLanguage?: string;
  /** Номера страниц для обработки (пусто = все) */
  pageNumbers?: number[];
  /** Максимальное время обработки на страницу (ms) */
  pageTimeout?: number;
}