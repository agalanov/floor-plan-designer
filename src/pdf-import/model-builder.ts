// ============================================================
// Model Builder Module
// Собирает standardized_2d_model.json из результатов
// парсинга, разделения и распознавания
// ============================================================

import {
  Standardized2DModel,
  PdfPage,
  Drawing,
  DocumentMetadata,
  SchemaVersion,
  ProcessingError,
  ConfidenceLevel,
  PdfImportOptions,
  CrossReference,
} from './types';
import { PdfParseResult } from './pdf-parser';
import { SplitResult } from './drawing-splitter';
import { RecognitionResult } from './geometry-recognizer';
import { DimensionRecognitionResult } from './dimension-recognizer';

/** Результат сборки модели */
export interface BuildResult {
  model: Standardized2DModel;
  errors: ProcessingError[];
}

/**
 * Сборщик standardized_2d_model.json
 */
export class ModelBuilder {
  private options: Required<PdfImportOptions>;

  constructor(options: PdfImportOptions = {}) {
    this.options = {
      rasterDpi: options.rasterDpi ?? 300,
      minConfidence: options.minConfidence ?? 'low',
      autoScale: options.autoScale ?? true,
      splitDrawings: options.splitDrawings ?? true,
      recognizeSemantics: options.recognizeSemantics ?? true,
      ocrLanguage: options.ocrLanguage ?? 'eng+rus',
      pageNumbers: options.pageNumbers ?? [],
      pageTimeout: options.pageTimeout ?? 60000,
      manualScale: options.manualScale,
    };
  }

  /**
   * Собирает полную модель из результатов всех этапов обработки
   */
  build(
    parseResult: PdfParseResult,
    splitResults: Map<number, SplitResult>,
    recognitionResults: Map<string, RecognitionResult>,
    dimensionResults: Map<string, DimensionRecognitionResult>,
    sourceFileName: string,
    sourceFileSize: number,
    startTime: number
  ): BuildResult {
    const errors: ProcessingError[] = [...parseResult.errors];

    // Собираем страницы
    const pages: PdfPage[] = parseResult.pages.map(page => {
      const splitResult = splitResults.get(page.pageNumber);

      if (splitResult && splitResult.drawings.length > 0) {
        // Обрабатываем каждый чертеж на странице
        const drawings: Drawing[] = splitResult.drawings.map(drawing => {
          const drawingKey = `${page.pageNumber}_${drawing.index}`;
          const recognition = recognitionResults.get(drawingKey);
          const dimensions = dimensionResults.get(drawingKey);

          return {
            ...drawing,
            // Результаты распознавания геометрии
            walls: recognition?.walls || [],
            openings: recognition?.openings || [],
            rooms: recognition?.rooms || [],
            axes: recognition?.axes || [],
            // Результаты распознавания размеров
            dimensions: dimensions?.dimensions || [],
            elevations: dimensions?.elevations || [],
            annotations: dimensions?.annotations || [],
            // Обновляем уровень уверенности
            confidence: this.combineConfidence([
              drawing.confidence,
              recognition ? this.overallConfidenceFromRecognition(recognition) : 'unknown',
              dimensions ? this.overallConfidenceFromDimension(dimensions) : 'unknown',
            ]),
            errors: [
              ...drawing.errors,
              ...(recognition?.errors || []),
              ...(dimensions?.errors || []),
            ],
          };
        });

        return {
          ...page,
          drawings,
          errors: [...page.errors, ...(splitResult.errors || [])],
        };
      }

      return page;
    });

    // Вычисляем общий уровень уверенности
    const overallConfidence = this.calculateOverallConfidence(pages);

    // Создаем перекрестные ссылки между чертежами
    const crossReferences = this.buildCrossReferences(pages);

    // Собираем модель
    const model: Standardized2DModel = {
      schemaVersion: {
        major: 1,
        minor: 0,
        patch: 0,
      },
      metadata: {
        sourceFile: sourceFileName,
        fileName: sourceFileName.split('/').pop() || sourceFileName,
        fileSize: sourceFileSize,
        pageCount: pages.length,
        processedAt: new Date().toISOString(),
        processingTime: Date.now() - startTime,
      },
      unit: 'mm',
      pages,
      globalErrors: errors,
      overallConfidence,
      crossReferences: crossReferences.length > 0 ? crossReferences : undefined,
    };

    return { model, errors };
  }

  /**
   * Вычисляет общий уровень уверенности по всем страницам
   */
  private calculateOverallConfidence(pages: PdfPage[]): ConfidenceLevel {
    if (pages.length === 0) return 'unknown';

    const confidences: ConfidenceLevel[] = [];

    for (const page of pages) {
      for (const drawing of page.drawings) {
        confidences.push(drawing.confidence);
      }
    }

    if (confidences.length === 0) return 'unknown';
    return this.combineConfidence(confidences);
  }

  /**
   * Строит перекрестные ссылки между чертежами
   */
  private buildCrossReferences(pages: PdfPage[]): CrossReference[] {
    const references: CrossReference[] = [];

    // Ищем связи между чертежами по подписям
    for (let pi = 0; pi < pages.length; pi++) {
      const page = pages[pi];

      for (let di = 0; di < page.drawings.length; di++) {
        const drawing = page.drawings[di];

        // Ищем ссылки на другие чертежи в аннотациях
        for (const annot of drawing.annotations) {
          const refMatch = annot.text.match(/(?:лист|разрез|узел|фасад|вид)\s*(\d+)/i);
          if (refMatch) {
            const refNum = parseInt(refMatch[1], 10);
            // Ищем целевой чертеж
            for (let tpi = 0; tpi < pages.length; tpi++) {
              for (let tdi = 0; tdi < pages[tpi].drawings.length; tdi++) {
                if (pages[tpi].drawings[tdi].index === refNum) {
                  references.push({
                    sourceDrawing: { pageIndex: pi, drawingIndex: di },
                    targetDrawing: { pageIndex: tpi, drawingIndex: tdi },
                    relationType: 'section_reference',
                    description: annot.text,
                  });
                }
              }
            }
          }
        }
      }
    }

    return references;
  }

  /**
   * Комбинирует несколько уровней уверенности
   */
  private combineConfidence(levels: ConfidenceLevel[]): ConfidenceLevel {
    const order: ConfidenceLevel[] = ['high', 'medium', 'low', 'unknown'];
    let worst = 0;

    for (const level of levels) {
      const idx = order.indexOf(level);
      if (idx > worst) worst = idx;
    }

    return order[worst];
  }

  /**
   * Вычисляет общий уровень уверенности из результатов распознавания геометрии
   */
  private overallConfidenceFromRecognition(result: RecognitionResult): ConfidenceLevel {
    const allConfidences: ConfidenceLevel[] = [];

    const addConfidences = (items: any[]) => {
      for (const item of items) {
        if (item.confidence) allConfidences.push(item.confidence);
      }
    };

    addConfidences(result.walls);
    addConfidences(result.openings);
    addConfidences(result.rooms);
    addConfidences(result.axes);

    if (allConfidences.length === 0) {
      return result.errors.length > 0 ? 'low' : 'unknown';
    }

    return this.combineConfidence(allConfidences);
  }

  /**
   * Вычисляет общий уровень уверенности из результатов распознавания размеров
   */
  private overallConfidenceFromDimension(result: DimensionRecognitionResult): ConfidenceLevel {
    const allConfidences: ConfidenceLevel[] = [];

    const addConfidences = (items: any[]) => {
      for (const item of items) {
        if (item.confidence) allConfidences.push(item.confidence);
      }
    };

    addConfidences(result.dimensions);
    addConfidences(result.elevations);
    addConfidences(result.annotations);

    if (allConfidences.length === 0) {
      return result.errors.length > 0 ? 'low' : 'unknown';
    }

    return this.combineConfidence(allConfidences);
  }

  /**
   * Сериализует модель в JSON
   */
  serialize(model: Standardized2DModel): string {
    return JSON.stringify(model, null, 2);
  }

  /**
   * Десериализует модель из JSON
   */
  deserialize(json: string): Standardized2DModel {
    return JSON.parse(json) as Standardized2DModel;
  }
}

export default ModelBuilder;