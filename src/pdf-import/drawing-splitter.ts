// ============================================================
// Drawing Splitter Module
// Разделяет страницу PDF на отдельные чертежи
// Поддерживает: многочертежные страницы, разные этажи,
// фундамент, кровлю, фасады, разрезы
// ============================================================

import {
  PdfPage,
  Drawing,
  DrawingType,
  GeometryElement,
  LineGeometry,
  RectangleGeometry,
  TextGeometry,
  BoundingBox,
  Point2D,
  Scale,
  ConfidenceLevel,
  ProcessingError,
} from './types';

/** Порог расстояния для кластеризации элементов (в пунктах) */
const CLUSTER_THRESHOLD = 20;

/** Минимальная площадь чертежа (в квадратных пунктах) */
const MIN_DRAWING_AREA = 5000;

/** Результат разделения */
export interface SplitResult {
  drawings: Drawing[];
  errors: ProcessingError[];
}

/**
 * Модуль разделения страницы на отдельные чертежи
 */
export class DrawingSplitter {
  /**
   * Разделяет страницу на отдельные чертежи
   */
  split(page: PdfPage): SplitResult {
    const errors: ProcessingError[] = [];
    const geometry = page.rawGeometry || [];

    if (!geometry || geometry.length === 0) {
      return {
        drawings: [],
        errors: [{
          code: 'NO_GEOMETRY',
          message: `Page ${page.pageNumber} has no geometry to split`,
          severity: 'warning',
          pageNumber: page.pageNumber,
        }],
      };
    }

    // Шаг 1: Кластеризация элементов по пространственной близости
    const clusters = this.clusterElements(geometry, page);

    if (clusters.length === 0) {
      errors.push({
        code: 'NO_CLUSTERS',
        message: `Could not form any drawing clusters on page ${page.pageNumber}`,
        severity: 'warning',
        pageNumber: page.pageNumber,
      });
      return { drawings: [], errors };
    }

    // Шаг 2: Для каждого кластера определяем тип чертежа и масштаб
    const drawings: Drawing[] = [];
    for (let i = 0; i < clusters.length; i++) {
      try {
        const drawing = this.createDrawingFromCluster(clusters[i], i, page);
        drawings.push(drawing);
      } catch (err) {
        errors.push({
          code: 'CLUSTER_ERROR',
          message: `Failed to process cluster ${i} on page ${page.pageNumber}: ${err instanceof Error ? err.message : String(err)}`,
          severity: 'warning',
          pageNumber: page.pageNumber,
          drawingIndex: i,
        });
      }
    }

    return { drawings, errors };
  }

  /**
   * Кластеризует геометрические элементы в группы чертежей
   */
  private clusterElements(
    geometry: GeometryElement[],
    page: PdfPage
  ): GeometryElement[][] {
    // Находим bounding box для каждого элемента
    const elementBounds = geometry.map(el => ({
      element: el,
      bounds: this.getElementBounds(el),
    }));

    // Кластеризация на основе перекрытия bounding box'ов
    const clusters: GeometryElement[][] = [];
    const assigned = new Set<string>();

    for (let i = 0; i < elementBounds.length; i++) {
      if (assigned.has(elementBounds[i].element.id)) continue;

      const cluster: GeometryElement[] = [elementBounds[i].element];
      assigned.add(elementBounds[i].element.id);

      let clusterBounds = elementBounds[i].bounds;

      // Расширяем кластер, добавляя близлежащие элементы
      let changed = true;
      while (changed) {
        changed = false;
        for (let j = 0; j < elementBounds.length; j++) {
          if (assigned.has(elementBounds[j].element.id)) continue;

          const elBounds = elementBounds[j].bounds;
          if (this.boundsOverlapOrClose(clusterBounds, elBounds, CLUSTER_THRESHOLD)) {
            cluster.push(elementBounds[j].element);
            assigned.add(elementBounds[j].element.id);
            clusterBounds = this.mergeBounds(clusterBounds, elBounds);
            changed = true;
          }
        }
      }

      // Проверяем, достаточно ли большой кластер
      const area = this.boundsArea(clusterBounds);
      if (area >= MIN_DRAWING_AREA) {
        clusters.push(cluster);
      }
    }

    // Сортируем кластеры по позиции на странице (сверху вниз, слева направо)
    clusters.sort((a, b) => {
      const ba = this.getClusterBounds(a);
      const bb = this.getClusterBounds(b);
      // Сначала по Y (сверху), потом по X (слева)
      const yDiff = ba.minY - bb.minY;
      if (Math.abs(yDiff) > 50) return yDiff;
      return ba.minX - bb.minX;
    });

    return clusters;
  }

  /**
   * Создает объект Drawing из кластера геометрии
   */
  private createDrawingFromCluster(
    cluster: GeometryElement[],
    index: number,
    page: PdfPage
  ): Drawing {
    const bounds = this.getClusterBounds(cluster);
    const scale = this.detectScale(cluster);
    const drawingType = this.detectDrawingType(cluster, bounds, scale);
    const label = this.findDrawingLabel(cluster);
    const layers = this.extractLayers(cluster);

    return {
      index,
      type: drawingType,
      label,
      boundingBox: bounds,
      scale,
      offset: { x: bounds.minX, y: bounds.minY },
      geometry: cluster,
      walls: [],
      openings: [],
      rooms: [],
      axes: [],
      dimensions: [],
      elevations: [],
      annotations: [],
      tables: [],
      layers,
      confidence: 'medium',
      errors: [],
    };
  }

  /**
   * Определяет масштаб чертежа
   */
  private detectScale(cluster: GeometryElement[]): Scale {
    // Ищем текстовые подписи, содержащие масштаб (например "М 1:100", "Scale 1:50")
    const scalePattern = /[МMм]\s*1\s*[:]\s*(\d+)/i;
    const scalePattern2 = /масштаб\s*1\s*[:]\s*(\d+)/i;

    for (const el of cluster) {
      if (el.type === 'text') {
        const text = (el as TextGeometry).text;
        const match = text.match(scalePattern) || text.match(scalePattern2);
        if (match) {
          const denominator = parseInt(match[1], 10);
          if (denominator > 0) {
            return {
              numerator: 1,
              denominator,
              unit: 'mm',
              factor: denominator,
              confidence: 'high',
            };
          }
        }
      }
    }

    // Если масштаб не найден, пытаемся определить по размерным линиям
    const dimensionScale = this.detectScaleFromDimensions(cluster);
    if (dimensionScale) return dimensionScale;

    // Если не удалось определить, возвращаем масштаб по умолчанию 1:100
    return {
      numerator: 1,
      denominator: 100,
      unit: 'mm',
      factor: 100,
      confidence: 'low',
    };
  }

  /**
   * Пытается определить масштаб по размерным линиям
   */
  private detectScaleFromDimensions(cluster: GeometryElement[]): Scale | null {
    // Ищем размерные линии (линии с выносными)
    const lines = cluster.filter(el => el.type === 'line') as LineGeometry[];

    for (const line of lines) {
      const length = Math.sqrt(
        Math.pow(line.end.x - line.start.x, 2) +
        Math.pow(line.end.y - line.start.y, 2)
      );

      // Ищем текстовую подпись рядом с линией
      const nearbyText = cluster.filter(el => {
        if (el.type !== 'text') return false;
        const text = el as TextGeometry;
        const dist = Math.sqrt(
          Math.pow(text.position.x - (line.start.x + line.end.x) / 2, 2) +
          Math.pow(text.position.y - (line.start.y + line.end.y) / 2, 2)
        );
        return dist < 50;
      }) as TextGeometry[];

      for (const text of nearbyText) {
        const numValue = parseFloat(text.text.replace(/[^0-9.,]/g, '').replace(',', '.'));
        if (!isNaN(numValue) && numValue > 0 && length > 0) {
          const ratio = numValue / length;
          if (ratio > 0.01 && ratio < 1000) {
            return {
              numerator: 1,
              denominator: Math.round(ratio),
              unit: 'mm',
              factor: ratio,
              confidence: 'medium',
            };
          }
        }
      }
    }

    return null;
  }

  /**
   * Определяет тип чертежа
   */
  private detectDrawingType(
    cluster: GeometryElement[],
    bounds: BoundingBox,
    scale: Scale
  ): DrawingType {
    // Ищем текстовые подписи, указывающие тип чертежа
    const typePatterns: Array<{ pattern: RegExp; type: DrawingType }> = [
      { pattern: /план\s*(этажа|1|2|3|4|5|6|7|8|9|10|подвал|цоколь|мансарда)/i, type: 'floor_plan' },
      { pattern: /план\s*(первого|второго|третьего|четвертого|пятого)/i, type: 'floor_plan' },
      { pattern: /фасад/i, type: 'elevation' },
      { pattern: /разрез/i, type: 'section' },
      { pattern: /фундамент/i, type: 'foundation' },
      { pattern: /кровл[яи]/i, type: 'roof' },
      { pattern: /узел\s*\d/i, type: 'detail' },
      { pattern: /генплан/i, type: 'general_plan' },
      { pattern: /ситуационный/i, type: 'general_plan' },
    ];

    for (const el of cluster) {
      if (el.type === 'text') {
        const text = (el as TextGeometry).text;
        for (const { pattern, type } of typePatterns) {
          if (pattern.test(text)) {
            return type;
          }
        }
      }
    }

    // Эвристика: если много замкнутых областей — это план этажа
    const rectCount = cluster.filter(el => el.type === 'rectangle').length;
    const lineCount = cluster.filter(el => el.type === 'line').length;

    if (rectCount > 5 && lineCount > 20) {
      return 'floor_plan';
    }

    // Если много вертикальных линий — возможно фасад
    if (lineCount > 10) {
      const lines = cluster.filter(el => el.type === 'line') as LineGeometry[];
      const verticalLines = lines.filter(l => {
        const dx = Math.abs(l.end.x - l.start.x);
        const dy = Math.abs(l.end.y - l.start.y);
        return dy > dx * 3;
      });
      if (verticalLines.length > lineCount * 0.5) {
        return 'elevation';
      }
    }

    return 'unknown';
  }

  /**
   * Ищет подпись/название чертежа
   */
  private findDrawingLabel(cluster: GeometryElement[]): string | undefined {
    // Ищем самый крупный текст в верхней части чертежа
    const texts = cluster
      .filter(el => el.type === 'text')
      .map(el => el as TextGeometry)
      .sort((a, b) => b.fontSize - a.fontSize);

    if (texts.length > 0) {
      // Берем текст с наибольшим шрифтом
      return texts[0].text;
    }

    return undefined;
  }

  /**
   * Извлекает информацию о слоях из геометрии
   */
  private extractLayers(cluster: GeometryElement[]): Drawing['layers'] {
    const layerMap = new Map<string, { count: number; color: Set<string> }>();

    for (const el of cluster) {
      if (!layerMap.has(el.layer)) {
        layerMap.set(el.layer, { count: 0, color: new Set() });
      }
      const info = layerMap.get(el.layer)!;
      info.count++;
      if (el.color) info.color.add(el.color);
    }

    return Array.from(layerMap.entries()).map(([name, info], idx) => ({
      id: `layer_${idx}`,
      name,
      color: info.color.values().next().value || undefined,
      visible: true,
      locked: false,
      order: idx,
    }));
  }

  // ---- Вспомогательные методы ----

  private getElementBounds(el: GeometryElement): BoundingBox {
    switch (el.type) {
      case 'line': {
        const line = el as LineGeometry;
        return {
          minX: Math.min(line.start.x, line.end.x),
          minY: Math.min(line.start.y, line.end.y),
          maxX: Math.max(line.start.x, line.end.x),
          maxY: Math.max(line.start.y, line.end.y),
        };
      }
      case 'rectangle': {
        const rect = el as RectangleGeometry;
        return {
          minX: rect.x,
          minY: rect.y,
          maxX: rect.x + rect.width,
          maxY: rect.y + rect.height,
        };
      }
      case 'circle': {
        const circ = el as any;
        return {
          minX: circ.center.x - circ.radius,
          minY: circ.center.y - circ.radius,
          maxX: circ.center.x + circ.radius,
          maxY: circ.center.y + circ.radius,
        };
      }
      case 'text': {
        const text = el as TextGeometry;
        return {
          minX: text.position.x - text.fontSize,
          minY: text.position.y - text.fontSize,
          maxX: text.position.x + text.fontSize * 10,
          maxY: text.position.y + text.fontSize,
        };
      }
      default:
        return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    }
  }

  private getClusterBounds(cluster: GeometryElement[]): BoundingBox {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const el of cluster) {
      const bounds = this.getElementBounds(el);
      minX = Math.min(minX, bounds.minX);
      minY = Math.min(minY, bounds.minY);
      maxX = Math.max(maxX, bounds.maxX);
      maxY = Math.max(maxY, bounds.maxY);
    }

    return { minX, minY, maxX, maxY };
  }

  private boundsOverlapOrClose(a: BoundingBox, b: BoundingBox, threshold: number): boolean {
    const overlapX = !(a.maxX + threshold < b.minX || b.maxX + threshold < a.minX);
    const overlapY = !(a.maxY + threshold < b.minY || b.maxY + threshold < a.minY);
    return overlapX && overlapY;
  }

  private mergeBounds(a: BoundingBox, b: BoundingBox): BoundingBox {
    return {
      minX: Math.min(a.minX, b.minX),
      minY: Math.min(a.minY, b.minY),
      maxX: Math.max(a.maxX, b.maxX),
      maxY: Math.max(a.maxY, b.maxY),
    };
  }

  private boundsArea(bounds: BoundingBox): number {
    return (bounds.maxX - bounds.minX) * (bounds.maxY - bounds.minY);
  }
}

export default DrawingSplitter;