// ============================================================
// Geometry Recognition Module
// Распознает семантические элементы чертежа:
// стены, перегородки, окна, двери, проемы, помещения, оси
// ============================================================

import {
  Drawing,
  GeometryElement,
  LineGeometry,
  RectangleGeometry,
  TextGeometry,
  Wall,
  WallType,
  Opening,
  OpeningType,
  Room,
  RoomType,
  GridAxis,
  Point2D,
  BoundingBox,
  ConfidenceLevel,
  ProcessingError,
  PolygonGeometry,
} from './types';

/** Порог параллельности (в радианах) */
const PARALLEL_THRESHOLD = 0.1;

/** Минимальная длина стены */
const MIN_WALL_LENGTH = 20;

/** Максимальная толщина стены */
const MAX_WALL_THICKNESS = 50;

/** Максимальное расстояние между параллельными линиями для стены */
const MAX_WALL_GAP = 60;

/** Минимальная ширина проема */
const MIN_OPENING_WIDTH = 10;

/** Максимальная ширина проема */
const MAX_OPENING_WIDTH = 300;

/** Результат распознавания */
export interface RecognitionResult {
  walls: Wall[];
  openings: Opening[];
  rooms: Room[];
  axes: GridAxis[];
  errors: ProcessingError[];
}

/**
 * Модуль распознавания геометрии чертежа
 */
export class GeometryRecognizer {
  /**
   * Запускает полный цикл распознавания
   */
  recognize(drawing: Drawing): RecognitionResult {
    const errors: ProcessingError[] = [];

    // Шаг 1: Находим стены (параллельные линии с определенным расстоянием)
    const walls = this.detectWalls(drawing.geometry, errors);

    // Шаг 2: Находим проемы (окна, двери) в стенах
    const openings = this.detectOpenings(drawing.geometry, walls, errors);

    // Шаг 3: Связываем проемы со стенами
    this.linkOpeningsToWalls(walls, openings);

    // Шаг 4: Находим помещения (замкнутые области)
    const rooms = this.detectRooms(walls, openings, errors);

    // Шаг 5: Находим координационные оси
    const axes = this.detectAxes(drawing.geometry, errors);

    return { walls, openings, rooms, axes, errors };
  }

  /**
   * Детектирует стены по параллельным линиям
   */
  private detectWalls(
    geometry: GeometryElement[],
    errors: ProcessingError[]
  ): Wall[] {
    const walls: Wall[] = [];
    const lines = geometry.filter(
      el => el.type === 'line' || el.type === 'polyline'
    ) as (LineGeometry | PolygonGeometry)[];

    if (lines.length < 2) return walls;

    // Извлекаем все сегменты линий
    const segments: Array<{ start: Point2D; end: Point2D; element: GeometryElement }> = [];

    for (const line of lines) {
      if (line.type === 'line') {
        const lineGeom = line as LineGeometry;
        segments.push({
          start: lineGeom.start,
          end: lineGeom.end,
          element: line,
        });
      } else if (line.type === 'polygon') {
        const poly = line as PolygonGeometry;
        for (let i = 0; i < poly.points.length - 1; i++) {
          segments.push({
            start: poly.points[i],
            end: poly.points[i + 1],
            element: line,
          });
        }
      }
    }

    // Группируем параллельные сегменты
    const parallelGroups = this.groupParallelSegments(segments);

    // В каждой группе ищем пары линий, образующих стену
    for (const group of parallelGroups) {
      if (group.length < 2) continue;

      // Сортируем по расстоянию от начала координат
      group.sort((a, b) => {
        const distA = Math.sqrt(a.start.x * a.start.x + a.start.y * a.start.y);
        const distB = Math.sqrt(b.start.x * b.start.x + b.start.y * b.start.y);
        return distA - distB;
      });

      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const wall = this.tryFormWall(group[i], group[j]);
          if (wall) {
            walls.push(wall);
          }
        }
      }
    }

    // Объединяем пересекающиеся стены
    return this.mergeOverlappingWalls(walls);
  }

  /**
   * Группирует параллельные сегменты линий
   */
  private groupParallelSegments(
    segments: Array<{ start: Point2D; end: Point2D; element: GeometryElement }>
  ): Array<Array<{ start: Point2D; end: Point2D; element: GeometryElement }>> {
    const groups: Array<Array<{ start: Point2D; end: Point2D; element: GeometryElement }>> = [];

    for (const seg of segments) {
      const angle = this.lineAngle(seg.start, seg.end);
      let placed = false;

      for (const group of groups) {
        const groupAngle = this.lineAngle(group[0].start, group[0].end);
        if (this.angleDifference(angle, groupAngle) < PARALLEL_THRESHOLD) {
          group.push(seg);
          placed = true;
          break;
        }
      }

      if (!placed) {
        groups.push([seg]);
      }
    }

    return groups;
  }

  /**
   * Пытается сформировать стену из двух параллельных линий
   */
  private tryFormWall(
    seg1: { start: Point2D; end: Point2D; element: GeometryElement },
    seg2: { start: Point2D; end: Point2D; element: GeometryElement }
  ): Wall | null {
    // Вычисляем расстояние между линиями
    const dist = this.distanceBetweenLines(seg1, seg2);

    // Проверяем, подходит ли расстояние под толщину стены
    if (dist < 2 || dist > MAX_WALL_THICKNESS) return null;

    // Вычисляем проекцию seg2 на seg1
    const proj = this.projectSegments(seg1, seg2);

    if (!proj) return null;

    // Длина стены — перекрытие проекций
    const wallLength = this.overlapLength(proj);

    if (wallLength < MIN_WALL_LENGTH) return null;

    // Средняя линия стены
    const midStart = {
      x: (proj.seg1Start.x + proj.seg2Start.x) / 2,
      y: (proj.seg1Start.y + proj.seg2Start.y) / 2,
    };
    const midEnd = {
      x: (proj.seg1End.x + proj.seg2End.x) / 2,
      y: (proj.seg1End.y + proj.seg2End.y) / 2,
    };

    // Определяем тип стены по толщине
    const wallType: WallType = dist > 30 ? 'exterior' : 'interior';

    const wallId = `wall_${Math.random().toString(36).substr(2, 9)}`;

    return {
      id: wallId,
      type: wallType,
      geometry: {
        id: `${wallId}_geom`,
        type: 'line',
        layer: 'walls',
        start: midStart,
        end: midEnd,
        confidence: 'high',
      },
      thickness: dist,
      length: wallLength,
      startPoint: midStart,
      endPoint: midEnd,
      layer: 'walls',
      connectedWalls: [],
      openings: [],
      confidence: 'high',
    };
  }

  /**
   * Объединяет пересекающиеся/накладывающиеся стены
   */
  private mergeOverlappingWalls(walls: Wall[]): Wall[] {
    if (walls.length <= 1) return walls;

    const merged: Wall[] = [];
    const used = new Set<string>();

    for (let i = 0; i < walls.length; i++) {
      if (used.has(walls[i].id)) continue;

      let current = walls[i];
      used.add(current.id);

      for (let j = i + 1; j < walls.length; j++) {
        if (used.has(walls[j].id)) continue;

        const mergedWall = this.tryMergeWalls(current, walls[j]);
        if (mergedWall) {
          used.add(walls[j].id);
          current = mergedWall;
          // Пробуем объединить снова
          j = i; // restart inner loop
        }
      }

      merged.push(current);
    }

    return merged;
  }

  /**
   * Пытается объединить две стены в одну
   */
  private tryMergeWalls(a: Wall, b: Wall): Wall | null {
    // Проверяем, параллельны ли стены
    const angleA = this.lineAngle(a.startPoint, a.endPoint);
    const angleB = this.lineAngle(b.startPoint, b.endPoint);

    if (this.angleDifference(angleA, angleB) > PARALLEL_THRESHOLD) return null;

    // Проверяем, находятся ли стены на одной линии
    const dist = this.pointToLineDistance(a.startPoint, b.startPoint, b.endPoint);
    if (dist > a.thickness) return null;

    // Проверяем перекрытие или соприкосновение
    const projA = this.projectPointOnLine(a.startPoint, b.startPoint, b.endPoint);
    const projB = this.projectPointOnLine(a.endPoint, b.startPoint, b.endPoint);

    const bLen = this.lineLength(b.startPoint, b.endPoint);
    const t = 0.01; // tolerance

    const aOnB = projA >= -t && projA <= bLen + t;
    const aOnBEnd = projB >= -t && projB <= bLen + t;

    if (!aOnB && !aOnBEnd) return null;

    // Объединяем: берем крайние точки
    const allPoints = [a.startPoint, a.endPoint, b.startPoint, b.endPoint];
    const projections = allPoints.map(p => ({
      point: p,
      proj: this.projectPointOnLine(p, b.startPoint, b.endPoint),
    }));

    projections.sort((x, y) => x.proj - y.proj);

    const newStart = projections[0].point;
    const newEnd = projections[projections.length - 1].point;

    return {
      id: a.id,
      type: a.type,
      geometry: {
        id: `${a.id}_merged`,
        type: 'line',
        layer: 'walls',
        start: newStart,
        end: newEnd,
        confidence: 'high',
      },
      thickness: Math.max(a.thickness, b.thickness),
      length: this.lineLength(newStart, newEnd),
      startPoint: newStart,
      endPoint: newEnd,
      layer: 'walls',
      connectedWalls: [...a.connectedWalls, b.id],
      openings: [...a.openings, ...b.openings],
      confidence: a.confidence === 'high' && b.confidence === 'high' ? 'high' : 'medium',
    };
  }

  /**
   * Детектирует проемы (окна, двери) в стенах
   */
  private detectOpenings(
    geometry: GeometryElement[],
    walls: Wall[],
    errors: ProcessingError[]
  ): Opening[] {
    const openings: Opening[] = [];

    // Ищем прямоугольники, которые могут быть проемами
    const rects = geometry.filter(el => el.type === 'rectangle') as RectangleGeometry[];

    for (const rect of rects) {
      // Проемы обычно имеют небольшую ширину относительно длины
      if (rect.width < MIN_OPENING_WIDTH || rect.width > MAX_OPENING_WIDTH) continue;
      if (rect.height < MIN_OPENING_WIDTH) continue;

      // Проверяем, находится ли прямоугольник на стене
      const wallId = this.findWallForOpening(rect, walls);
      if (!wallId) continue;

      // Определяем тип проема
      const openingType = this.detectOpeningType(rect, geometry);

      // Вычисляем позицию вдоль стены
      const wall = walls.find(w => w.id === wallId)!;
      const positionAlongWall = this.calculatePositionAlongWall(rect, wall);

      openings.push({
        id: `opening_${Math.random().toString(36).substr(2, 9)}`,
        type: openingType,
        wallId,
        geometry: rect,
        width: rect.width,
        height: rect.height,
        sillHeight: openingType === 'window' ? 80 : 0, // типичная высота подоконника
        positionAlongWall,
        confidence: 'medium',
      });
    }

    // Ищем проемы, обозначенные дугами (двери)
    const doorOpenings = this.detectDoorOpenings(geometry, walls);
    openings.push(...doorOpenings);

    return openings;
  }

  /**
   * Находит стену, к которой относится проем
   */
  private findWallForOpening(rect: RectangleGeometry, walls: Wall[]): string | null {
    const rectCenter = {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    };

    for (const wall of walls) {
      const dist = this.pointToLineDistance(rectCenter, wall.startPoint, wall.endPoint);
      if (dist < wall.thickness + 5) {
        return wall.id;
      }
    }

    return null;
  }

  /**
   * Определяет тип проема (окно/дверь)
   */
  private detectOpeningType(rect: RectangleGeometry, geometry: GeometryElement[]): OpeningType {
    // Двери часто имеют дугу открывания рядом
    const hasArc = geometry.some(el => el.type === 'arc');
    if (hasArc) return 'door';

    // Окна обычно шире, чем двери
    if (rect.width > 60 && rect.width < 200) return 'window';
    if (rect.width >= 50 && rect.width <= 110) return 'door';

    return 'unknown';
  }

  /**
   * Детектирует дверные проемы по дугам открывания
   */
  private detectDoorOpenings(
    geometry: GeometryElement[],
    walls: Wall[]
  ): Opening[] {
    const openings: Opening[] = [];

    // Ищем дуги — они часто обозначают дверные проемы
    const arcs = geometry.filter(el => el.type === 'arc');

    for (const arc of arcs) {
      const arcGeom = arc as any; // ArcGeometry
      const center = arcGeom.center;

      // Ищем стену рядом с центром дуги
      for (const wall of walls) {
        const dist = this.pointToLineDistance(center, wall.startPoint, wall.endPoint);
        if (dist < wall.thickness + 10) {
          const openingWidth = arcGeom.radius || 80;

          openings.push({
            id: `door_${Math.random().toString(36).substr(2, 9)}`,
            type: 'door',
            wallId: wall.id,
            geometry: {
              id: `door_geom_${openings.length}`,
              type: 'rectangle',
              layer: 'doors',
              x: center.x - openingWidth / 2,
              y: center.y - 5,
              width: openingWidth,
              height: 10,
              confidence: 'medium',
            },
            width: openingWidth,
            height: 200,
            positionAlongWall: this.calculatePositionAlongWall(
              { x: center.x, y: center.y, width: openingWidth, height: 10 } as any,
              wall
            ),
            swingDirection: 'inward',
            leafCount: 1,
            confidence: 'medium',
          });
          break;
        }
      }
    }

    return openings;
  }

  /**
   * Связывает проемы со стенами
   */
  private linkOpeningsToWalls(walls: Wall[], openings: Opening[]): void {
    for (const opening of openings) {
      const wall = walls.find(w => w.id === opening.wallId);
      if (wall && !wall.openings.includes(opening.id)) {
        wall.openings.push(opening.id);
      }
    }
  }

  /**
   * Детектирует помещения (замкнутые области)
   */
  private detectRooms(
    walls: Wall[],
    openings: Opening[],
    errors: ProcessingError[]
  ): Room[] {
    const rooms: Room[] = [];

    if (walls.length < 3) return rooms;

    // Строим граф стен
    const wallGraph = this.buildWallGraph(walls);

    // Находим циклы в графе — это помещения
    const cycles = this.findCycles(wallGraph);

    for (let i = 0; i < cycles.length; i++) {
      const cycle = cycles[i];
      const polygon = cycle.map(wallId => {
        const wall = walls.find(w => w.id === wallId)!;
        return wall.startPoint;
      });

      // Вычисляем площадь
      const area = this.polygonArea(polygon);
      if (area < 1000) continue; // слишком маленькая область

      // Вычисляем периметр
      const perimeter = this.polygonPerimeter(polygon);

      // Определяем тип помещения
      const roomType = this.detectRoomType(polygon, area, openings);

      // Ищем подпись помещения
      const roomLabel = undefined; // будет найдено на этапе распознавания текста

      rooms.push({
        id: `room_${Math.random().toString(36).substr(2, 9)}`,
        name: roomLabel || `Room ${i + 1}`,
        type: roomType,
        geometry: {
          id: `room_geom_${i}`,
          type: 'polygon',
          layer: 'rooms',
          points: polygon,
          confidence: 'medium',
        },
        area,
        perimeter,
        level: 0,
        walls: cycle,
        openings: [],
        label: undefined,
        confidence: 'medium',
      });
    }

    return rooms;
  }

  /**
   * Строит граф соединений стен
   */
  private buildWallGraph(walls: Wall[]): Map<string, string[]> {
    const graph = new Map<string, string[]>();

    for (const wall of walls) {
      graph.set(wall.id, []);
    }

    for (let i = 0; i < walls.length; i++) {
      for (let j = i + 1; j < walls.length; j++) {
        if (this.wallsAreConnected(walls[i], walls[j])) {
          graph.get(walls[i].id)!.push(walls[j].id);
          graph.get(walls[j].id)!.push(walls[i].id);
        }
      }
    }

    return graph;
  }

  /**
   * Проверяет, соединены ли две стены
   */
  private wallsAreConnected(a: Wall, b: Wall): boolean {
    const threshold = a.thickness + b.thickness;

    const aEnds = [a.startPoint, a.endPoint];
    const bEnds = [b.startPoint, b.endPoint];

    for (const aEnd of aEnds) {
      for (const bEnd of bEnds) {
        const dist = Math.sqrt(
          Math.pow(aEnd.x - bEnd.x, 2) + Math.pow(aEnd.y - bEnd.y, 2)
        );
        if (dist < threshold) return true;
      }
    }

    return false;
  }

  /**
   * Находит циклы в графе стен (алгоритм поиска фундаментальных циклов)
   */
  private findCycles(graph: Map<string, string[]>): string[][] {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const parent = new Map<string, string | null>();

    const dfs = (node: string, par: string | null) => {
      visited.add(node);
      parent.set(node, par);

      const neighbors = graph.get(node) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          dfs(neighbor, node);
        } else if (neighbor !== par && parent.get(node) !== neighbor) {
          // Найден цикл
          const cycle: string[] = [neighbor, node];
          let current = node;
          while (parent.get(current) !== neighbor && parent.get(current) !== null) {
            current = parent.get(current)!;
            cycle.push(current);
          }
          if (cycle.length >= 3) {
            cycles.push(cycle);
          }
        }
      }
    };

    const nodeKeys = Array.from(graph.keys());
    for (const node of nodeKeys) {
      if (!visited.has(node)) {
        dfs(node, null);
      }
    }

    // Удаляем дубликаты циклов
    const uniqueCycles = this.deduplicateCycles(cycles);

    return uniqueCycles;
  }

  /**
   * Удаляет дубликаты циклов
   */
  private deduplicateCycles(cycles: string[][]): string[][] {
    const unique = new Map<string, string[]>();

    for (const cycle of cycles) {
      const sorted = [...cycle].sort();
      const key = sorted.join(',');

      if (!unique.has(key)) {
        unique.set(key, cycle);
      }
    }

    return Array.from(unique.values());
  }

  /**
   * Определяет тип помещения
   */
  private detectRoomType(
    polygon: Point2D[],
    area: number,
    openings: Opening[]
  ): RoomType {
    // По площади и пропорциям определяем тип
    const bounds = this.polygonBounds(polygon);
    const width = bounds.maxX - bounds.minX;
    const height = bounds.maxY - bounds.minY;
    const aspectRatio = width / height;

    // Маленькие помещения
    if (area < 50000) {
      if (aspectRatio > 2) return 'corridor';
      return 'bathroom';
    }

    // Средние помещения
    if (area < 150000) {
      if (aspectRatio > 1.5) return 'hallway';
      return 'bedroom';
    }

    // Большие помещения
    if (area < 300000) return 'living_room';

    return 'unknown';
  }

  /**
   * Детектирует координационные оси
   */
  private detectAxes(
    geometry: GeometryElement[],
    errors: ProcessingError[]
  ): GridAxis[] {
    const axes: GridAxis[] = [];
    const lines = geometry.filter(el => el.type === 'line') as LineGeometry[];

    // Ищем длинные линии с маркерами (окружностями) на концах
    const longLines = lines.filter(l => {
      const len = this.lineLength(l.start, l.end);
      return len > 100;
    });

    // Ищем окружности (маркеры осей)
    const circles = geometry.filter(el => el.type === 'circle') as any[];

    for (const line of longLines) {
      const angle = this.lineAngle(line.start, line.end);
      const isHorizontal = Math.abs(Math.sin(angle)) < 0.1;
      const isVertical = Math.abs(Math.cos(angle)) < 0.1;

      if (!isHorizontal && !isVertical) continue;

      // Проверяем, есть ли маркер на конце линии
      const hasMarker = circles.some((c: any) => {
        const distToStart = Math.sqrt(
          Math.pow(c.center.x - line.start.x, 2) +
          Math.pow(c.center.y - line.start.y, 2)
        );
        const distToEnd = Math.sqrt(
          Math.pow(c.center.x - line.end.x, 2) +
          Math.pow(c.center.y - line.end.y, 2)
        );
        return distToStart < 10 || distToEnd < 10;
      });

      if (!hasMarker) continue;

      // Ищем подпись оси рядом с маркером
      const label = this.findAxisLabel(line, geometry);

      axes.push({
        id: `axis_${axes.length}`,
        label: label || String.fromCharCode(65 + axes.length),
        type: isHorizontal ? 'horizontal' : 'vertical',
        geometry: {
          id: `axis_geom_${axes.length}`,
          type: 'line',
          layer: 'axes',
          start: line.start,
          end: line.end,
          confidence: 'medium',
        },
        position: isHorizontal ? line.start.y : line.start.x,
        labelPosition: line.end,
        confidence: 'medium',
      });
    }

    return axes;
  }

  /**
   * Ищет подпись оси рядом с линией
   */
  private findAxisLabel(
    line: LineGeometry,
    geometry: GeometryElement[]
  ): string | undefined {
    const texts = geometry.filter(el => el.type === 'text') as TextGeometry[];

    for (const text of texts) {
      const distToEnd = Math.sqrt(
        Math.pow(text.position.x - line.end.x, 2) +
        Math.pow(text.position.y - line.end.y, 2)
      );

      if (distToEnd < 30) {
        const cleaned = text.text.trim();
        if (/^[A-Za-zА-Яа-я0-9]+$/.test(cleaned)) {
          return cleaned;
        }
      }
    }

    return undefined;
  }

  // ---- Вспомогательные геометрические методы ----

  private lineAngle(start: Point2D, end: Point2D): number {
    return Math.atan2(end.y - start.y, end.x - start.x);
  }

  private angleDifference(a: number, b: number): number {
    let diff = Math.abs(a - b);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    return diff;
  }

  private lineLength(start: Point2D, end: Point2D): number {
    return Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
  }

  private distanceBetweenLines(
    seg1: { start: Point2D; end: Point2D },
    seg2: { start: Point2D; end: Point2D }
  ): number {
    // Расстояние от середины seg1 до seg2
    const mid1 = {
      x: (seg1.start.x + seg1.end.x) / 2,
      y: (seg1.start.y + seg1.end.y) / 2,
    };
    return this.pointToLineDistance(mid1, seg2.start, seg2.end);
  }

  private pointToLineDistance(point: Point2D, lineStart: Point2D, lineEnd: Point2D): number {
    const dx = lineEnd.x - lineStart.x;
    const dy = lineEnd.y - lineStart.y;
    const lengthSq = dx * dx + dy * dy;

    if (lengthSq === 0) {
      return Math.sqrt(
        Math.pow(point.x - lineStart.x, 2) + Math.pow(point.y - lineStart.y, 2)
      );
    }

    const t = Math.max(0, Math.min(1,
      ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / lengthSq
    ));

    const projX = lineStart.x + t * dx;
    const projY = lineStart.y + t * dy;

    return Math.sqrt(
      Math.pow(point.x - projX, 2) + Math.pow(point.y - projY, 2)
    );
  }

  private projectPointOnLine(
    point: Point2D,
    lineStart: Point2D,
    lineEnd: Point2D
  ): number {
    const dx = lineEnd.x - lineStart.x;
    const dy = lineEnd.y - lineStart.y;
    const lengthSq = dx * dx + dy * dy;

    if (lengthSq === 0) return 0;

    return ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / Math.sqrt(lengthSq);
  }

  private projectSegments(
    seg1: { start: Point2D; end: Point2D },
    seg2: { start: Point2D; end: Point2D }
  ): {
    seg1Start: Point2D;
    seg1End: Point2D;
    seg2Start: Point2D;
    seg2End: Point2D;
  } | null {
    // Проецируем seg2 на seg1
    const t1 = this.projectPointOnLine(seg2.start, seg1.start, seg1.end);
    const t2 = this.projectPointOnLine(seg2.end, seg1.start, seg1.end);
    const len1 = this.lineLength(seg1.start, seg1.end);

    if (len1 === 0) return null;

    const dx = (seg1.end.x - seg1.start.x) / len1;
    const dy = (seg1.end.y - seg1.start.y) / len1;

    return {
      seg1Start: {
        x: seg1.start.x + Math.max(0, Math.min(len1, Math.min(t1, t2))) * dx,
        y: seg1.start.y + Math.max(0, Math.min(len1, Math.min(t1, t2))) * dy,
      },
      seg1End: {
        x: seg1.start.x + Math.max(0, Math.min(len1, Math.max(t1, t2))) * dx,
        y: seg1.start.y + Math.max(0, Math.min(len1, Math.max(t1, t2))) * dy,
      },
      seg2Start: {
        x: seg2.start.x,
        y: seg2.start.y,
      },
      seg2End: {
        x: seg2.end.x,
        y: seg2.end.y,
      },
    };
  }

  private overlapLength(proj: {
    seg1Start: Point2D;
    seg1End: Point2D;
    seg2Start: Point2D;
    seg2End: Point2D;
  }): number {
    return this.lineLength(proj.seg1Start, proj.seg1End);
  }

  private calculatePositionAlongWall(
    element: { x: number; y: number; width: number; height: number },
    wall: Wall
  ): number {
    const wallLen = this.lineLength(wall.startPoint, wall.endPoint);
    if (wallLen === 0) return 0;

    const centerX = element.x + element.width / 2;
    const centerY = element.y + element.height / 2;

    const proj = this.projectPointOnLine(
      { x: centerX, y: centerY },
      wall.startPoint,
      wall.endPoint
    );

    return Math.max(0, Math.min(1, proj / wallLen));
  }

  private polygonArea(polygon: Point2D[]): number {
    let area = 0;
    for (let i = 0; i < polygon.length; i++) {
      const j = (i + 1) % polygon.length;
      area += polygon[i].x * polygon[j].y;
      area -= polygon[j].x * polygon[i].y;
    }
    return Math.abs(area) / 2;
  }

  private polygonPerimeter(polygon: Point2D[]): number {
    let perimeter = 0;
    for (let i = 0; i < polygon.length; i++) {
      const j = (i + 1) % polygon.length;
      perimeter += this.lineLength(polygon[i], polygon[j]);
    }
    return perimeter;
  }

  private polygonBounds(polygon: Point2D[]): BoundingBox {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of polygon) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    return { minX, minY, maxX, maxY };
  }
}

export default GeometryRecognizer;