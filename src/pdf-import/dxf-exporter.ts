// ============================================================
// DXF Export Module
// Восстанавливает 2D-чертеж из standardized_2d_model.json в DXF
// с правильной геометрией, масштабом, слоями и размерами
// ============================================================

import {
  Standardized2DModel,
  Drawing,
  Wall,
  Opening,
  Room,
  GridAxis,
  DimensionLine,
  GeometryElement,
  LineGeometry,
  RectangleGeometry,
  CircleGeometry,
  TextGeometry,
  Point2D,
  DxfExportOptions,
} from './types';

/**
 * Экспортер в DXF (Drawing Exchange Format)
 * Поддерживает версии R12-R2018
 */
export class DxfExporter {
  private options: Required<DxfExportOptions>;

  constructor(options: DxfExportOptions = {}) {
    this.options = {
      unit: options.unit ?? 'mm',
      version: options.version ?? 'R2000',
      layerFilter: options.layerFilter ?? [],
      pageIndex: options.pageIndex ?? 0,
      drawingIndex: options.drawingIndex ?? 0,
    };
  }

  /**
   * Экспортирует модель в DXF строку
   */
  export(model: Standardized2DModel): string {
    const page = model.pages[this.options.pageIndex];
    if (!page) return this.createEmptyDxf('Page not found');

    const drawing = page.drawings[this.options.drawingIndex];
    if (!drawing) return this.createEmptyDxf('Drawing not found');

    return this.exportDrawing(drawing, model.unit);
  }

  /**
   * Экспортирует чертеж в DXF
   */
  exportDrawing(drawing: Drawing, unit: string): string {
    const lines: string[] = [];

    // Заголовок DXF
    lines.push(...this.header());

    // Таблица (слои, типы линий, стили)
    lines.push(...this.tables(drawing));

    // Entities (геометрия)
    lines.push(...this.entities(drawing));

    // Конец файла
    lines.push('  0');
    lines.push('EOF');

    return lines.join('\r\n');
  }

  /**
   * Заголовок DXF файла
   */
  private header(): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('SECTION');
    lines.push('  2');
    lines.push('HEADER');

    // Единицы измерения
    lines.push('  9');
    lines.push('$INSUNITS');
    lines.push(' 70');
    lines.push(this.unitCode());

    // Масштаб
    lines.push('  9');
    lines.push('$MEASUREMENT');
    lines.push(' 70');
    lines.push('1'); // Metric

    lines.push('  0');
    lines.push('ENDSEC');

    return lines;
  }

  /**
   * Таблицы DXF (слои, типы линий)
   */
  private tables(drawing: Drawing): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('SECTION');
    lines.push('  2');
    lines.push('TABLES');

    // Таблица слоев
    lines.push('  0');
    lines.push('TABLE');
    lines.push('  2');
    lines.push('LAYER');

    const allLayers = this.collectLayers(drawing);
    lines.push(' 70');
    lines.push(String(allLayers.length + 1)); // количество слоев + 1 (0 слой)

    // Слой 0 (по умолчанию)
    lines.push('  0');
    lines.push('LAYER');
    lines.push('  2');
    lines.push('0');
    lines.push(' 70');
    lines.push('0');
    lines.push(' 62');
    lines.push('7');
    lines.push('  6');
    lines.push('CONTINUOUS');

    // Пользовательские слои
    for (const layer of allLayers) {
      lines.push('  0');
      lines.push('LAYER');
      lines.push('  2');
      lines.push(layer.name);
      lines.push(' 70');
      lines.push('0');
      lines.push(' 62');
      lines.push(this.colorNumber(layer.color || '#000000'));
      lines.push('  6');
      lines.push('CONTINUOUS');
    }

    lines.push('  0');
    lines.push('ENDTAB');

    // Таблица типов линий
    lines.push('  0');
    lines.push('TABLE');
    lines.push('  2');
    lines.push('LTYPE');
    lines.push(' 70');
    lines.push('4');

    const linetypes = ['CONTINUOUS', 'DASHED', 'DOTTED', 'DASHDOT'];
    for (const lt of linetypes) {
      lines.push('  0');
      lines.push('LTYPE');
      lines.push('  2');
      lines.push(lt);
      lines.push(' 70');
      lines.push('0');
      lines.push('  3');
      lines.push(lt);
      lines.push(' 72');
      lines.push('65');
      lines.push(' 73');
      lines.push('0');
      lines.push(' 40');
      lines.push('0.0');
    }

    lines.push('  0');
    lines.push('ENDTAB');

    lines.push('  0');
    lines.push('ENDSEC');

    return lines;
  }

  /**
   * Entities (геометрические объекты)
   */
  private entities(drawing: Drawing): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('SECTION');
    lines.push('  2');
    lines.push('ENTITIES');

    // 1. Стены
    for (const wall of drawing.walls) {
      lines.push(...this.wallToDxf(wall));
    }

    // 2. Проемы
    for (const opening of drawing.openings) {
      lines.push(...this.openingToDxf(opening));
    }

    // 3. Координационные оси
    for (const axis of drawing.axes) {
      lines.push(...this.axisToDxf(axis));
    }

    // 4. Размерные линии
    for (const dim of drawing.dimensions) {
      lines.push(...this.dimensionToDxf(dim));
    }

    // 5. Аннотации
    for (const annot of drawing.annotations) {
      lines.push(...this.textToDxf(annot.text, annot.geometry.position, 'annotations'));
    }

    // 6. Подписи помещений
    for (const room of drawing.rooms) {
      const center = this.polygonCenter(room.geometry.points);
      lines.push(...this.textToDxf(
        `${room.name} ${(room.area / 1000000).toFixed(2)}m2`,
        center,
        'rooms'
      ));
    }

    // 7. Сырая геометрия (если нет семантических элементов)
    if (drawing.walls.length === 0) {
      for (const geom of drawing.geometry) {
        lines.push(...this.geometryToDxf(geom));
      }
    }

    lines.push('  0');
    lines.push('ENDSEC');

    return lines;
  }

  /**
   * Конвертирует стену в DXF (две параллельные линии)
   */
  private wallToDxf(wall: Wall): string[] {
    const lines: string[] = [];
    const angle = Math.atan2(
      wall.endPoint.y - wall.startPoint.y,
      wall.endPoint.x - wall.startPoint.x
    );
    const perpAngle = angle + Math.PI / 2;
    const halfThick = wall.thickness / 2;

    // Две параллельные линии (контур стены)
    const offsets = [
      { dx: Math.cos(perpAngle) * halfThick, dy: Math.sin(perpAngle) * halfThick },
      { dx: -Math.cos(perpAngle) * halfThick, dy: -Math.sin(perpAngle) * halfThick },
    ];

    for (const offset of offsets) {
      lines.push(...this.lineToDxf(
        { x: wall.startPoint.x + offset.dx, y: wall.startPoint.y + offset.dy },
        { x: wall.endPoint.x + offset.dx, y: wall.endPoint.y + offset.dy },
        'walls'
      ));
    }

    // Средняя линия (штриховая для внутренних стен)
    if (wall.type === 'interior') {
      lines.push(...this.lineToDxf(
        wall.startPoint,
        wall.endPoint,
        'walls',
        'DASHED'
      ));
    }

    return lines;
  }

  /**
   * Конвертирует проем в DXF
   */
  private openingToDxf(opening: Opening): string[] {
    const lines: string[] = [];
    const g = opening.geometry;

    if (opening.type === 'window') {
      // Окно — прямоугольник
      lines.push(...this.rectToDxf(g.x, g.y, g.width, g.height, 'windows'));
      // Линия посередине
      lines.push(...this.lineToDxf(
        { x: g.x, y: g.y + g.height / 2 },
        { x: g.x + g.width, y: g.y + g.height / 2 },
        'windows'
      ));
    } else if (opening.type === 'door') {
      // Дверь — проем и дуга
      lines.push(...this.rectToDxf(g.x, g.y, g.width, g.height, 'doors'));
      // Дуга открывания
      lines.push(...this.arcToDxf(
        { x: g.x, y: g.y + g.height },
        g.width,
        0,
        Math.PI / 2,
        'doors'
      ));
    } else {
      lines.push(...this.rectToDxf(g.x, g.y, g.width, g.height, 'openings'));
    }

    return lines;
  }

  /**
   * Конвертирует ось в DXF
   */
  private axisToDxf(axis: GridAxis): string[] {
    const lines: string[] = [];
    const g = axis.geometry;

    // Ось (штриховая линия)
    lines.push(...this.lineToDxf(g.start, g.end, 'axes', 'DASHDOT'));

    // Маркер (окружность)
    lines.push(...this.circleToDxf(g.end, 5, 'axes'));

    // Подпись
    lines.push(...this.textToDxf(axis.label, {
      x: g.end.x,
      y: g.end.y + 7,
    }, 'axes'));

    return lines;
  }

  /**
   * Конвертирует размерную линию в DXF
   */
  private dimensionToDxf(dim: DimensionLine): string[] {
    const lines: string[] = [];
    const g = dim.geometry;

    // Размерная линия
    lines.push(...this.lineToDxf(g.start, g.end, 'dimensions'));

    // Выносные линии
    for (const ext of dim.extensionLines) {
      lines.push(...this.lineToDxf(ext.start, ext.end, 'dimensions'));
    }

    // Текст размера
    const midX = (g.start.x + g.end.x) / 2;
    const midY = (g.start.y + g.end.y) / 2;
    lines.push(...this.textToDxf(
      `${dim.value}`,
      { x: midX, y: midY + (dim.direction === 'horizontal' ? -8 : 8) },
      'dimensions'
    ));

    return lines;
  }

  /**
   * Конвертирует геометрический элемент в DXF
   */
  private geometryToDxf(geom: GeometryElement): string[] {
    switch (geom.type) {
      case 'line': {
        const line = geom as LineGeometry;
        return this.lineToDxf(line.start, line.end, geom.layer);
      }
      case 'rectangle': {
        const rect = geom as RectangleGeometry;
        return this.rectToDxf(rect.x, rect.y, rect.width, rect.height, geom.layer);
      }
      case 'circle': {
        const circ = geom as CircleGeometry;
        return this.circleToDxf(circ.center, circ.radius, geom.layer);
      }
      case 'text': {
        const text = geom as TextGeometry;
        return this.textToDxf(text.text, text.position, geom.layer);
      }
      default:
        return [];
    }
  }

  // ---- DXF Примитивы ----

  private lineToDxf(start: Point2D, end: Point2D, layer: string, linetype?: string): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('LINE');
    lines.push('  8');
    lines.push(layer);
    lines.push(' 10');
    lines.push(this.fmt(start.x));
    lines.push(' 20');
    lines.push(this.fmt(start.y));
    lines.push(' 11');
    lines.push(this.fmt(end.x));
    lines.push(' 21');
    lines.push(this.fmt(end.y));

    if (linetype) {
      lines.push('  6');
      lines.push(linetype);
    }

    return lines;
  }

  private rectToDxf(x: number, y: number, w: number, h: number, layer: string): string[] {
    const lines: string[] = [];

    const corners = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];

    // Полилиния (замкнутый прямоугольник)
    lines.push('  0');
    lines.push('LWPOLYLINE');
    lines.push('  8');
    lines.push(layer);
    lines.push(' 90');
    lines.push('4'); // 4 вершины
    lines.push(' 70');
    lines.push('1'); // замкнутая

    for (const p of corners) {
      lines.push(' 10');
      lines.push(this.fmt(p.x));
      lines.push(' 20');
      lines.push(this.fmt(p.y));
    }

    return lines;
  }

  private circleToDxf(center: Point2D, radius: number, layer: string): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('CIRCLE');
    lines.push('  8');
    lines.push(layer);
    lines.push(' 10');
    lines.push(this.fmt(center.x));
    lines.push(' 20');
    lines.push(this.fmt(center.y));
    lines.push(' 40');
    lines.push(this.fmt(radius));

    return lines;
  }

  private arcToDxf(center: Point2D, radius: number, startAngle: number, endAngle: number, layer: string): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('ARC');
    lines.push('  8');
    lines.push(layer);
    lines.push(' 10');
    lines.push(this.fmt(center.x));
    lines.push(' 20');
    lines.push(this.fmt(center.y));
    lines.push(' 40');
    lines.push(this.fmt(radius));
    lines.push(' 50');
    lines.push(this.fmt(startAngle * 180 / Math.PI));
    lines.push(' 51');
    lines.push(this.fmt(endAngle * 180 / Math.PI));

    return lines;
  }

  private textToDxf(text: string, position: Point2D, layer: string): string[] {
    const lines: string[] = [];

    lines.push('  0');
    lines.push('TEXT');
    lines.push('  8');
    lines.push(layer);
    lines.push(' 10');
    lines.push(this.fmt(position.x));
    lines.push(' 20');
    lines.push(this.fmt(position.y));
    lines.push(' 40');
    lines.push('2.5'); // высота текста
    lines.push('  1');
    lines.push(text);
    lines.push(' 72');
    lines.push('1'); // horizontal justification = center
    lines.push(' 11');
    lines.push(this.fmt(position.x));
    lines.push(' 21');
    lines.push(this.fmt(position.y));

    return lines;
  }

  // ---- Вспомогательные методы ----

  private collectLayers(drawing: Drawing): Array<{ name: string; color: string }> {
    const layerSet = new Map<string, string>();

    // Стены
    for (const wall of drawing.walls) {
      layerSet.set('walls', '#333333');
    }
    // Проемы
    for (const opening of drawing.openings) {
      layerSet.set(opening.type === 'window' ? 'windows' : 'doors', '#666666');
    }
    // Оси
    if (drawing.axes.length > 0) layerSet.set('axes', '#00aa00');
    // Размеры
    if (drawing.dimensions.length > 0) layerSet.set('dimensions', '#ff0000');
    // Помещения
    if (drawing.rooms.length > 0) layerSet.set('rooms', '#000000');
    // Аннотации
    if (drawing.annotations.length > 0) layerSet.set('annotations', '#000000');

    // Слои из геометрии
    for (const geom of drawing.geometry) {
      if (!layerSet.has(geom.layer)) {
        layerSet.set(geom.layer, geom.color || '#000000');
      }
    }

    return Array.from(layerSet.entries()).map(([name, color]) => ({ name, color }));
  }

  private unitCode(): string {
    const unitMap: Record<string, string> = {
      'mm': '4',
      'cm': '5',
      'm': '6',
      'in': '1',
      'ft': '2',
    };
    return unitMap[this.options.unit] || '4';
  }

  private colorNumber(color: string): string {
    // Простейшее преобразование цвета в номер DXF
    const colorMap: Record<string, string> = {
      '#000000': '7',
      '#ff0000': '1',
      '#00ff00': '3',
      '#0000ff': '5',
      '#ffff00': '2',
      '#ff00ff': '6',
      '#00ffff': '4',
      '#ffffff': '7',
      '#333333': '8',
      '#666666': '9',
      '#00aa00': '3',
      '#ff6666': '1',
    };
    return colorMap[color.toLowerCase()] || '7';
  }

  private fmt(value: number): string {
    return value.toFixed(3);
  }

  private polygonCenter(points: Point2D[]): Point2D {
    let cx = 0, cy = 0;
    for (const p of points) {
      cx += p.x;
      cy += p.y;
    }
    return { x: cx / points.length, y: cy / points.length };
  }

  private createEmptyDxf(reason: string): string {
    return `0
SECTION
2
HEADER
9
$ACADVER
1
AC1006
9
$INSUNITS
70
4
0
ENDSEC
0
SECTION
2
ENTITIES
0
TEXT
8
0
10
0.0
20
0.0
40
2.5
1
${reason}
0
ENDSEC
0
EOF`;
  }
}

export default DxfExporter;