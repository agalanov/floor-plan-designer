// ============================================================
// Dimension & Label Recognition Module
// Распознает размерные линии, выноски, подписи, маркеры высот
// ============================================================

import {
  Drawing,
  GeometryElement,
  LineGeometry,
  TextGeometry,
  DimensionLine,
  ElevationMarker,
  Annotation,
  Point2D,
  ConfidenceLevel,
  ProcessingError,
  Unit,
} from './types';

/** Максимальное расстояние от размерной линии до текста */
const TEXT_TO_DIMENSION_MAX_DIST = 30;

/** Максимальное расстояние от выносной линии до стены */
const EXTENSION_LINE_MAX_DIST = 20;

/** Результат распознавания */
export interface DimensionRecognitionResult {
  dimensions: DimensionLine[];
  elevations: ElevationMarker[];
  annotations: Annotation[];
  errors: ProcessingError[];
}

/**
 * Модуль распознавания размеров и подписей
 */
export class DimensionRecognizer {
  /**
   * Запускает распознавание размеров и подписей
   */
  recognize(drawing: Drawing): DimensionRecognitionResult {
    const errors: ProcessingError[] = [];
    const geometry = drawing.geometry;

    // Шаг 1: Находим размерные линии
    const dimensions = this.detectDimensionLines(geometry, errors);

    // Шаг 2: Находим маркеры высот
    const elevations = this.detectElevationMarkers(geometry, errors);

    // Шаг 3: Находим аннотации и выноски
    const annotations = this.detectAnnotations(geometry, errors);

    return { dimensions, elevations, annotations, errors };
  }

  /**
   * Детектирует размерные линии
   */
  private detectDimensionLines(
    geometry: GeometryElement[],
    errors: ProcessingError[]
  ): DimensionLine[] {
    const dimensions: DimensionLine[] = [];
    const lines = geometry.filter(el => el.type === 'line') as LineGeometry[];
    const texts = geometry.filter(el => el.type === 'text') as TextGeometry[];

    if (lines.length < 2) return dimensions;

    // Ищем параллельные линии с текстом между ними
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const dim = this.tryFormDimension(lines[i], lines[j], texts);
        if (dim) {
          dimensions.push(dim);
        }
      }
    }

    // Удаляем дубликаты
    return this.deduplicateDimensions(dimensions);
  }

  /**
   * Пытается сформировать размерную линию из пары линий
   */
  private tryFormDimension(
    line1: LineGeometry,
    line2: LineGeometry,
    texts: TextGeometry[]
  ): DimensionLine | null {
    // Проверяем, параллельны ли линии
    const angle1 = Math.atan2(
      line1.end.y - line1.start.y,
      line1.end.x - line1.start.x
    );
    const angle2 = Math.atan2(
      line2.end.y - line2.start.y,
      line2.end.x - line2.start.x
    );

    const angleDiff = Math.abs(angle1 - angle2);
    if (angleDiff > 0.1 && Math.abs(angleDiff - Math.PI) > 0.1) return null;

    // Определяем направление
    const isHorizontal = Math.abs(Math.sin(angle1)) < 0.2;
    const isVertical = Math.abs(Math.cos(angle1)) < 0.2;

    if (!isHorizontal && !isVertical) return null;

    // Вычисляем расстояние между линиями
    const mid1 = {
      x: (line1.start.x + line1.end.x) / 2,
      y: (line1.start.y + line1.end.y) / 2,
    };
    const mid2 = {
      x: (line2.start.x + line2.end.x) / 2,
      y: (line2.start.y + line2.end.y) / 2,
    };

    const dist = Math.sqrt(
      Math.pow(mid2.x - mid1.x, 2) + Math.pow(mid2.y - mid1.y, 2)
    );

    // Размерные линии обычно на расстоянии 10-200 пунктов от объекта
    if (dist < 10 || dist > 500) return null;

    // Ищем текст между линиями
    const textGeom = this.findDimensionText(line1, line2, texts);

    // Вычисляем значение размера
    let value: number;
    if (isHorizontal) {
      value = Math.abs(line1.end.x - line1.start.x);
    } else {
      value = Math.abs(line1.end.y - line1.start.y);
    }

    // Если есть текст, пытаемся извлечь числовое значение
    let confidence: ConfidenceLevel = 'medium';
    if (textGeom) {
      const parsedValue = this.parseDimensionValue(textGeom.text);
      if (parsedValue !== null) {
        value = parsedValue;
        confidence = 'high';
      }
    }

    // Создаем выносные линии (перпендикуляры к размерной)
    const extensionLines = this.createExtensionLines(line1, line2);
    const dimId = `dim_${Math.random().toString(36).substr(2, 9)}`;

    return {
      id: dimId,
      geometry: {
        id: `${dimId}_geom`,
        type: 'line',
        layer: 'dimensions',
        start: line1.start,
        end: line1.end,
        confidence,
      },
      value,
      unit: 'mm',
      textGeometry: textGeom || undefined,
      extensionLines,
      direction: isHorizontal ? 'horizontal' : isVertical ? 'vertical' : 'angled',
      referenceElements: [],
      confidence,
    };
  }

  /**
   * Ищет текст размерной подписи между двумя линиями
   */
  private findDimensionText(
    line1: LineGeometry,
    line2: LineGeometry,
    texts: TextGeometry[]
  ): TextGeometry | null {
    const midX = (line1.start.x + line1.end.x + line2.start.x + line2.end.x) / 4;
    const midY = (line1.start.y + line1.end.y + line2.start.y + line2.end.y) / 4;

    let closest: TextGeometry | null = null;
    let minDist = TEXT_TO_DIMENSION_MAX_DIST;

    for (const text of texts) {
      const dist = Math.sqrt(
        Math.pow(text.position.x - midX, 2) +
        Math.pow(text.position.y - midY, 2)
      );

      if (dist < minDist) {
        // Проверяем, содержит ли текст число
        if (/\d/.test(text.text)) {
          minDist = dist;
          closest = text;
        }
      }
    }

    return closest;
  }

  /**
   * Парсит числовое значение из текста размерной подписи
   */
  private parseDimensionValue(text: string): number | null {
    // Убираем единицы измерения и пробелы
    const cleaned = text
      .replace(/[мМмM]/g, '')
      .replace(/[cCсС][мM]/g, '')
      .replace(/[mM][mM]/g, '')
      .replace(/\s/g, '')
      .trim();

    const match = cleaned.match(/(\d+)[.,]?(\d*)/);
    if (match) {
      const value = parseFloat(match[0].replace(',', '.'));
      if (!isNaN(value) && value > 0) {
        return value;
      }
    }

    return null;
  }

  /**
   * Создает выносные линии для размерной линии
   */
  private createExtensionLines(
    line1: LineGeometry,
    line2: LineGeometry
  ): LineGeometry[] {
    const extensions: LineGeometry[] = [];

    // Выносные линии от концов размерной к объекту
    const points = [
      { start: line1.start, end: line2.start },
      { start: line1.end, end: line2.end },
    ];

    for (let i = 0; i < points.length; i++) {
      extensions.push({
        id: `ext_${i}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'line',
        layer: 'dimensions',
        start: points[i].start,
        end: points[i].end,
        confidence: 'medium',
      });
    }

    return extensions;
  }

  /**
   * Удаляет дубликаты размерных линий
   */
  private deduplicateDimensions(dimensions: DimensionLine[]): DimensionLine[] {
    const unique: DimensionLine[] = [];
    const seen = new Set<string>();

    for (const dim of dimensions) {
      const key = `${Math.round(dim.value)}_${dim.direction}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(dim);
      }
    }

    return unique;
  }

  /**
   * Детектирует маркеры высот (отметки уровня)
   */
  private detectElevationMarkers(
    geometry: GeometryElement[],
    errors: ProcessingError[]
  ): ElevationMarker[] {
    const markers: ElevationMarker[] = [];
    const texts = geometry.filter(el => el.type === 'text') as TextGeometry[];

    // Ищем текст с отметками высот (например, "±0.000", "+3.600", "-0.300")
    const elevationPattern = /^[±+\-]?\s*\d+[.,]\d{3}\s*$/;

    for (const text of texts) {
      const cleaned = text.text.trim();
      if (elevationPattern.test(cleaned)) {
        const value = parseFloat(cleaned.replace(/[±+\s]/g, '').replace(',', '.'));
        if (!isNaN(value)) {
          markers.push({
            id: `elev_${markers.length}`,
            value,
            unit: 'm',
            type: value === 0 ? 'absolute' : 'relative',
            geometry: text,
            position: text.position,
            confidence: 'high',
          });
        }
      }
    }

    return markers;
  }

  /**
   * Детектирует аннотации и выноски
   */
  private detectAnnotations(
    geometry: GeometryElement[],
    errors: ProcessingError[]
  ): Annotation[] {
    const annotations: Annotation[] = [];
    const texts = geometry.filter(el => el.type === 'text') as TextGeometry[];
    const lines = geometry.filter(el => el.type === 'line') as LineGeometry[];

    // Ищем текст с линией-выноской рядом
    for (const text of texts) {
      // Пропускаем размерные подписи и маркеры высот
      if (/\d+[.,]\d{3}/.test(text.text)) continue;
      if (text.text.length < 2) continue;

      // Ищем линию-выноску рядом с текстом
      const leaderLine = this.findLeaderLine(text, lines);

      annotations.push({
        id: `annot_${annotations.length}`,
        text: text.text,
        geometry: text,
        leaderLine: leaderLine ? {
          id: `leader_${annotations.length}`,
          type: 'polyline',
          layer: 'annotations',
          points: leaderLine,
          closed: false,
          confidence: 'medium',
        } : undefined,
        confidence: leaderLine ? 'high' : 'medium',
      });
    }

    return annotations;
  }

  /**
   * Ищет линию-выноску рядом с текстом
   */
  private findLeaderLine(
    text: TextGeometry,
    lines: LineGeometry[]
  ): Point2D[] | null {
    const textEnd = {
      x: text.position.x + text.fontSize * text.text.length * 0.5,
      y: text.position.y,
    };

    for (const line of lines) {
      const distToStart = Math.sqrt(
        Math.pow(line.start.x - textEnd.x, 2) +
        Math.pow(line.start.y - textEnd.y, 2)
      );

      if (distToStart < 20) {
        return [line.start, line.end];
      }
    }

    return null;
  }
}

export default DimensionRecognizer;