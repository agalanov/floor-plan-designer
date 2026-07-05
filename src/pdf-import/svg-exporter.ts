// ============================================================
// SVG Export Module
// Восстанавливает 2D-чертеж из standardized_2d_model.json в SVG
// с правильной геометрией, масштабом и размерами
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
  SvgExportOptions,
  BoundingBox,
} from './types';

/** Цветовая тема */
interface ColorTheme {
  background: string;
  wall: string;
  wallStroke: string;
  opening: string;
  openingStroke: string;
  door: string;
  window: string;
  room: string;
  roomFill: string;
  dimension: string;
  dimensionText: string;
  axis: string;
  axisLabel: string;
  annotation: string;
  grid: string;
  hatch: string;
}

const THEMES: Record<string, ColorTheme> = {
  light: {
    background: '#ffffff',
    wall: '#333333',
    wallStroke: '#000000',
    opening: '#ffffff',
    openingStroke: '#666666',
    door: '#8B4513',
    window: '#87CEEB',
    room: '#000000',
    roomFill: 'rgba(200, 200, 200, 0.1)',
    dimension: '#ff0000',
    dimensionText: '#ff0000',
    axis: '#00aa00',
    axisLabel: '#00aa00',
    annotation: '#000000',
    grid: '#e0e0e0',
    hatch: '#cccccc',
  },
  dark: {
    background: '#1e1e1e',
    wall: '#cccccc',
    wallStroke: '#ffffff',
    opening: '#1e1e1e',
    openingStroke: '#999999',
    door: '#D2691E',
    window: '#4682B4',
    room: '#ffffff',
    roomFill: 'rgba(100, 100, 100, 0.15)',
    dimension: '#ff6666',
    dimensionText: '#ff6666',
    axis: '#66ff66',
    axisLabel: '#66ff66',
    annotation: '#ffffff',
    grid: '#333333',
    hatch: '#555555',
  },
  architectural: {
    background: '#f5f0e8',
    wall: '#000000',
    wallStroke: '#000000',
    opening: '#f5f0e8',
    openingStroke: '#000000',
    door: '#000000',
    window: '#000000',
    room: '#000000',
    roomFill: 'rgba(200, 200, 200, 0.05)',
    dimension: '#0000ff',
    dimensionText: '#0000ff',
    axis: '#00aa00',
    axisLabel: '#00aa00',
    annotation: '#000000',
    grid: '#d4d0c8',
    hatch: '#000000',
  },
};

/**
 * Экспортер в SVG
 */
export class SvgExporter {
  private options: Required<SvgExportOptions>;
  private theme: ColorTheme;

  constructor(options: SvgExportOptions = {}) {
    this.options = {
      scale: options.scale ?? 1,
      unit: options.unit ?? 'mm',
      showDimensions: options.showDimensions ?? true,
      showLabels: options.showLabels ?? true,
      showAxes: options.showAxes ?? true,
      layerFilter: options.layerFilter ?? [],
      colorTheme: options.colorTheme ?? 'architectural',
      pageIndex: options.pageIndex ?? 0,
      drawingIndex: options.drawingIndex ?? 0,
    };
    this.theme = THEMES[this.options.colorTheme] || THEMES.architectural;
  }

  /**
   * Экспортирует модель в SVG строку
   */
  export(model: Standardized2DModel): string {
    const page = model.pages[this.options.pageIndex];
    if (!page) {
      return this.createErrorSvg('Page not found');
    }

    const drawing = page.drawings[this.options.drawingIndex];
    if (!drawing) {
      return this.createErrorSvg('Drawing not found');
    }

    return this.exportDrawing(drawing, model.unit);
  }

  /**
   * Экспортирует конкретный чертеж в SVG
   */
  exportDrawing(drawing: Drawing, unit: string): string {
    const bounds = drawing.boundingBox;
    const scale = this.options.scale;
    const margin = 50;

    // Вычисляем размеры SVG
    const svgWidth = (bounds.maxX - bounds.minX + margin * 2) * scale;
    const svgHeight = (bounds.maxY - bounds.minY + margin * 2) * scale;

    // Трансформация координат (PDF → SVG с учетом offset)
    const tx = (x: number) => (x - bounds.minX + margin) * scale;
    const ty = (y: number) => (bounds.maxY - y + margin) * scale;

    const elements: string[] = [];

    // Заголовок SVG
    elements.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    elements.push(`<svg xmlns="http://www.w3.org/2000/svg"`);
    elements.push(`  width="${svgWidth}" height="${svgHeight}"`);
    elements.push(`  viewBox="0 0 ${svgWidth} ${svgHeight}"`);
    elements.push(`  style="background-color: ${this.theme.background}">`);

    // Дефолтные стили
    elements.push(`  <defs>`);
    elements.push(`    <style>`);
    elements.push(`      .wall { fill: none; stroke: ${this.theme.wall}; stroke-width: ${2 * scale}; }`);
    elements.push(`      .wall-fill { fill: ${this.theme.wall}; stroke: ${this.theme.wallStroke}; stroke-width: ${0.5 * scale}; }`);
    elements.push(`      .opening { fill: ${this.theme.opening}; stroke: ${this.theme.openingStroke}; stroke-width: ${0.5 * scale}; }`);
    elements.push(`      .door { fill: none; stroke: ${this.theme.door}; stroke-width: ${1 * scale}; }`);
    elements.push(`      .window { fill: ${this.theme.window}; stroke: ${this.theme.openingStroke}; stroke-width: ${0.5 * scale}; }`);
    elements.push(`      .dimension { fill: none; stroke: ${this.theme.dimension}; stroke-width: ${0.3 * scale}; }`);
    elements.push(`      .dimension-text { fill: ${this.theme.dimensionText}; font-size: ${8 * scale}px; font-family: Arial; }`);
    elements.push(`      .axis { fill: none; stroke: ${this.theme.axis}; stroke-width: ${0.3 * scale}; stroke-dasharray: ${4 * scale},${2 * scale}; }`);
    elements.push(`      .axis-label { fill: ${this.theme.axisLabel}; font-size: ${8 * scale}px; font-family: Arial; }`);
    elements.push(`      .room-label { fill: ${this.theme.room}; font-size: ${7 * scale}px; font-family: Arial; text-anchor: middle; }`);
    elements.push(`      .annotation { fill: ${this.theme.annotation}; font-size: ${6 * scale}px; font-family: Arial; }`);
    elements.push(`      .grid { fill: none; stroke: ${this.theme.grid}; stroke-width: ${0.2 * scale}; }`);
    elements.push(`    </style>`);
    elements.push(`  </defs>`);

    // 1. Сетка
    elements.push(...this.renderGrid(bounds, tx, ty, scale));

    // 2. Стены (толстые линии)
    for (const wall of drawing.walls) {
      elements.push(...this.renderWall(wall, tx, ty, scale));
    }

    // 3. Проемы (окна, двери)
    for (const opening of drawing.openings) {
      elements.push(...this.renderOpening(opening, tx, ty, scale));
    }

    // 4. Помещения (подписи)
    if (this.options.showLabels) {
      for (const room of drawing.rooms) {
        elements.push(...this.renderRoom(room, tx, ty, scale));
      }
    }

    // 5. Координационные оси
    if (this.options.showAxes) {
      for (const axis of drawing.axes) {
        elements.push(...this.renderAxis(axis, tx, ty, scale));
      }
    }

    // 6. Размерные линии
    if (this.options.showDimensions) {
      for (const dim of drawing.dimensions) {
        elements.push(...this.renderDimension(dim, tx, ty, scale));
      }
    }

    // 7. Аннотации
    if (this.options.showLabels) {
      for (const annot of drawing.annotations) {
        elements.push(...this.renderAnnotation(annot, tx, ty, scale));
      }
    }

    // 8. Сырая геометрия (если нет семантических элементов)
    if (drawing.walls.length === 0) {
      for (const geom of drawing.geometry) {
        elements.push(...this.renderGeometry(geom, tx, ty, scale));
      }
    }

    // 9. Информация о масштабе
    elements.push(...this.renderScaleInfo(drawing, tx, ty, scale));

    elements.push(`</svg>`);

    return elements.join('\n');
  }

  /**
   * Рендерит сетку
   */
  private renderGrid(bounds: BoundingBox, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const gridStep = 100 * scale;

    const startX = Math.floor(bounds.minX / 100) * 100;
    const startY = Math.floor(bounds.minY / 100) * 100;

    for (let x = startX; x <= bounds.maxX; x += 100) {
      lines.push(`  <line class="grid" x1="${tx(x)}" y1="${ty(bounds.minY)}" x2="${tx(x)}" y2="${ty(bounds.maxY)}" />`);
    }
    for (let y = startY; y <= bounds.maxY; y += 100) {
      lines.push(`  <line class="grid" x1="${tx(bounds.minX)}" y1="${ty(y)}" x2="${tx(bounds.maxX)}" y2="${ty(y)}" />`);
    }

    return lines;
  }

  /**
   * Рендерит стену
   */
  private renderWall(wall: Wall, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const angle = Math.atan2(
      wall.endPoint.y - wall.startPoint.y,
      wall.endPoint.x - wall.startPoint.x
    );

    // Толщина стены в пикселях SVG
    const thickness = wall.thickness * scale;

    // Рисуем стену как закрашенный прямоугольник
    const midX = (wall.startPoint.x + wall.endPoint.x) / 2;
    const midY = (wall.startPoint.y + wall.endPoint.y) / 2;
    const length = Math.sqrt(
      Math.pow(wall.endPoint.x - wall.startPoint.x, 2) +
      Math.pow(wall.endPoint.y - wall.startPoint.y, 2)
    );

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Трансформированный прямоугольник
    const x1 = -length / 2;
    const y1 = -thickness / 2;
    const x2 = length;
    const y2 = thickness;

    lines.push(`  <rect class="wall-fill" x="${tx(midX) + x1 * cos * scale - y1 * sin * scale - tx(0)}" y="${ty(midY) + x1 * sin * scale + y1 * cos * scale - ty(0)}" width="${x2 * scale}" height="${y2 * scale}" transform="rotate(${angle * 180 / Math.PI}, ${tx(midX)}, ${ty(midY)})" />`);

    return lines;
  }

  /**
   * Рендерит проем
   */
  private renderOpening(opening: Opening, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const g = opening.geometry;

    if (opening.type === 'window') {
      // Окно — прямоугольник с линией посередине
      lines.push(`  <rect class="window" x="${tx(g.x)}" y="${ty(g.y + g.height)}" width="${g.width * scale}" height="${g.height * scale}" />`);
      // Линия посередине окна
      lines.push(`  <line class="window" x1="${tx(g.x)}" y1="${ty(g.y + g.height / 2)}" x2="${tx(g.x + g.width)}" y2="${ty(g.y + g.height / 2)}" />`);
    } else if (opening.type === 'door') {
      // Дверь — прямоугольник и дуга открывания
      lines.push(`  <rect class="opening" x="${tx(g.x)}" y="${ty(g.y + g.height)}" width="${g.width * scale}" height="${g.height * scale}" />`);
      // Дуга открывания
      const sweepFlag = opening.swingDirection === 'left' ? 0 : 1;
      lines.push(`  <path class="door" d="M ${tx(g.x)} ${ty(g.y + g.height)} A ${g.width * scale} ${g.width * scale} 0 0 ${sweepFlag} ${tx(g.x + g.width)} ${ty(g.y + g.height)}" />`);
    } else {
      // Проем — просто прямоугольник
      lines.push(`  <rect class="opening" x="${tx(g.x)}" y="${ty(g.y + g.height)}" width="${g.width * scale}" height="${g.height * scale}" />`);
    }

    return lines;
  }

  /**
   * Рендерит помещение (подпись)
   */
  private renderRoom(room: Room, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const center = this.polygonCenter(room.geometry.points);

    lines.push(`  <text class="room-label" x="${tx(center.x)}" y="${ty(center.y)}">${room.name}</text>`);
    lines.push(`  <text class="room-label" x="${tx(center.x)}" y="${ty(center.y) + 10 * scale}">${(room.area / 1000000).toFixed(2)} м²</text>`);

    return lines;
  }

  /**
   * Рендерит координационную ось
   */
  private renderAxis(axis: GridAxis, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const g = axis.geometry;

    lines.push(`  <line class="axis" x1="${tx(g.start.x)}" y1="${ty(g.start.y)}" x2="${tx(g.end.x)}" y2="${ty(g.end.y)}" />`);

    // Маркер на конце оси (окружность)
    const markerRadius = 5 * scale;
    lines.push(`  <circle class="axis" cx="${tx(g.end.x)}" cy="${ty(g.end.y)}" r="${markerRadius}" fill="${this.theme.axisLabel}" />`);

    // Подпись оси
    lines.push(`  <text class="axis-label" x="${tx(g.end.x)}" y="${ty(g.end.y) + markerRadius + 3 * scale}" text-anchor="middle">${axis.label}</text>`);

    return lines;
  }

  /**
   * Рендерит размерную линию
   */
  private renderDimension(dim: DimensionLine, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const g = dim.geometry;

    // Размерная линия
    lines.push(`  <line class="dimension" x1="${tx(g.start.x)}" y1="${ty(g.start.y)}" x2="${tx(g.end.x)}" y2="${ty(g.end.y)}" />`);

    // Стрелки на концах
    const angle = Math.atan2(g.end.y - g.start.y, g.end.x - g.start.x);
    const arrowSize = 4 * scale;

    // Стрелка в начале
    lines.push(`  <polygon class="dimension" points="${this.arrowPoints(g.start, angle + Math.PI, arrowSize, tx, ty)}" />`);
    // Стрелка в конце
    lines.push(`  <polygon class="dimension" points="${this.arrowPoints(g.end, angle, arrowSize, tx, ty)}" />`);

    // Выносные линии
    for (const ext of dim.extensionLines) {
      lines.push(`  <line class="dimension" x1="${tx(ext.start.x)}" y1="${ty(ext.start.y)}" x2="${tx(ext.end.x)}" y2="${ty(ext.end.y)}" />`);
    }

    // Текст размера
    const midX = (g.start.x + g.end.x) / 2;
    const midY = (g.start.y + g.end.y) / 2;
    const textOffset = dim.direction === 'horizontal' ? -8 * scale : 8 * scale;

    lines.push(`  <text class="dimension-text" x="${tx(midX)}" y="${ty(midY) + textOffset}" text-anchor="middle">${dim.value} ${dim.unit}</text>`);

    return lines;
  }

  /**
   * Рендерит аннотацию
   */
  private renderAnnotation(annot: any, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const g = annot.geometry;

    lines.push(`  <text class="annotation" x="${tx(g.position.x)}" y="${ty(g.position.y)}">${this.escapeXml(annot.text)}</text>`);

    return lines;
  }

  /**
   * Рендерит сырой геометрический элемент
   */
  private renderGeometry(geom: GeometryElement, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];

    switch (geom.type) {
      case 'line': {
        const line = geom as LineGeometry;
        lines.push(`  <line class="grid" x1="${tx(line.start.x)}" y1="${ty(line.start.y)}" x2="${tx(line.end.x)}" y2="${ty(line.end.y)}" stroke="${geom.color || '#000'}" stroke-width="${(geom.strokeWidth || 1) * scale}" />`);
        break;
      }
      case 'rectangle': {
        const rect = geom as RectangleGeometry;
        lines.push(`  <rect class="grid" x="${tx(rect.x)}" y="${ty(rect.y + rect.height)}" width="${rect.width * scale}" height="${rect.height * scale}" stroke="${geom.color || '#000'}" stroke-width="${(geom.strokeWidth || 1) * scale}" fill="none" />`);
        break;
      }
      case 'circle': {
        const circ = geom as CircleGeometry;
        lines.push(`  <circle class="grid" cx="${tx(circ.center.x)}" cy="${ty(circ.center.y)}" r="${circ.radius * scale}" stroke="${geom.color || '#000'}" stroke-width="${(geom.strokeWidth || 1) * scale}" fill="none" />`);
        break;
      }
      case 'text': {
        const text = geom as TextGeometry;
        lines.push(`  <text class="annotation" x="${tx(text.position.x)}" y="${ty(text.position.y)}" font-size="${text.fontSize * scale}">${this.escapeXml(text.text)}</text>`);
        break;
      }
    }

    return lines;
  }

  /**
   * Рендерит информацию о масштабе
   */
  private renderScaleInfo(drawing: Drawing, tx: Function, ty: Function, scale: number): string[] {
    const lines: string[] = [];
    const bounds = drawing.boundingBox;
    const margin = 50;

    const infoY = ty(bounds.minY) - 10 * scale;
    const infoX = tx(bounds.minX);

    lines.push(`  <text class="annotation" x="${infoX}" y="${infoY}" font-size="${7 * scale}px">Масштаб: 1:${drawing.scale.denominator}</text>`);
    lines.push(`  <text class="annotation" x="${infoX}" y="${infoY + 10 * scale}" font-size="${7 * scale}px">Тип: ${drawing.type}</text>`);

    return lines;
  }

  // ---- Вспомогательные методы ----

  private arrowPoints(point: Point2D, angle: number, size: number, tx: Function, ty: Function): string {
    const p1 = {
      x: point.x + size * Math.cos(angle + 0.5),
      y: point.y + size * Math.sin(angle + 0.5),
    };
    const p2 = {
      x: point.x + size * Math.cos(angle - 0.5),
      y: point.y + size * Math.sin(angle - 0.5),
    };
    return `${tx(point.x)},${ty(point.y)} ${tx(p1.x)},${ty(p1.y)} ${tx(p2.x)},${ty(p2.y)}`;
  }

  private polygonCenter(points: Point2D[]): Point2D {
    let cx = 0, cy = 0;
    for (const p of points) {
      cx += p.x;
      cy += p.y;
    }
    return { x: cx / points.length, y: cy / points.length };
  }

  private escapeXml(text: string): string {
    const apos = String.fromCharCode(38, 97, 112, 111, 115, 59); // '
    const amp = String.fromCharCode(38, 97, 109, 112, 59); // &
    const lt = String.fromCharCode(38, 108, 116, 59); // <
    const gt = String.fromCharCode(38, 103, 116, 59); // >
    const quot = String.fromCharCode(38, 113, 117, 111, 116, 59); // "
    return text
      .replace(/&/g, amp)
      .replace(/</g, lt)
      .replace(/>/g, gt)
      .replace(/"/g, quot)
      .replace(/'/g, apos);
  }

  private createErrorSvg(message: string): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100">
  <text x="20" y="50" font-family="Arial" font-size="14" fill="red">${this.escapeXml(message)}</text>
</svg>`;
  }
}

export default SvgExporter;