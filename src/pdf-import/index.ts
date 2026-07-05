// ============================================================
// PDF Import Module - Main Entry Point
// Единый API для загрузки PDF, распознавания и экспорта
// ============================================================

import {
  Standardized2DModel,
  PdfImportOptions,
  SvgExportOptions,
  DxfExportOptions,
  ProcessingError,
} from './types';
import { PdfParser, PdfParseResult } from './pdf-parser';
import { DrawingSplitter, SplitResult } from './drawing-splitter';
import { GeometryRecognizer, RecognitionResult } from './geometry-recognizer';
import { DimensionRecognizer, DimensionRecognitionResult } from './dimension-recognizer';
import { ModelBuilder, BuildResult } from './model-builder';
import { SvgExporter } from './svg-exporter';
import { DxfExporter } from './dxf-exporter';

/** Полный результат импорта PDF */
export interface PdfImportResult {
  model: Standardized2DModel;
  json: string;
  errors: ProcessingError[];
  processingTime: number;
}

/** Результат экспорта */
export interface ExportResult {
  svg?: string;
  dxf?: string;
  errors: ProcessingError[];
}

/**
 * Главный класс модуля импорта PDF
 * Объединяет все этапы обработки в единый конвейер
 */
export class PdfImportModule {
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
   * Полный цикл импорта PDF:
   * 1. Загрузка и парсинг PDF
   * 2. Разделение страниц на чертежи
   * 3. Распознавание геометрии (стены, окна, двери)
   * 4. Распознавание размеров и подписей
   * 5. Сборка standardized_2d_model.json
   */
  async importPdf(file: File | ArrayBuffer | Uint8Array, fileName?: string): Promise<PdfImportResult> {
    const startTime = Date.now();
    const errors: ProcessingError[] = [];

    // Шаг 1: Загрузка PDF
    let data: ArrayBuffer;
    if (file instanceof File) {
      data = await file.arrayBuffer();
      fileName = fileName || file.name;
    } else if (file instanceof Uint8Array) {
      data = file.buffer as ArrayBuffer;
    } else {
      data = file;
    }

    const fileSize = data.byteLength;
    const sourceFileName = fileName || 'unknown.pdf';

    // Шаг 2: Парсинг PDF
    const parser = new PdfParser(this.options);
    const parseResult: PdfParseResult = await parser.parse(data);
    errors.push(...parseResult.errors);

    // Шаг 3: Разделение страниц на чертежи
    const splitter = new DrawingSplitter();
    const splitResults = new Map<number, SplitResult>();

    for (const page of parseResult.pages) {
      const splitResult = splitter.split(page);
      splitResults.set(page.pageNumber, splitResult);
      errors.push(...splitResult.errors);
    }

    // Шаг 4: Распознавание геометрии
    const geometryRecognizer = new GeometryRecognizer();
    const recognitionResults = new Map<string, RecognitionResult>();

    for (const page of parseResult.pages) {
      const splitResult = splitResults.get(page.pageNumber);
      if (!splitResult) continue;

      for (const drawing of splitResult.drawings) {
        const key = `${page.pageNumber}_${drawing.index}`;
        const result = geometryRecognizer.recognize(drawing);
        recognitionResults.set(key, result);
        errors.push(...result.errors);
      }
    }

    // Шаг 5: Распознавание размеров
    const dimensionRecognizer = new DimensionRecognizer();
    const dimensionResults = new Map<string, DimensionRecognitionResult>();

    for (const page of parseResult.pages) {
      const splitResult = splitResults.get(page.pageNumber);
      if (!splitResult) continue;

      for (const drawing of splitResult.drawings) {
        const key = `${page.pageNumber}_${drawing.index}`;
        const result = dimensionRecognizer.recognize(drawing);
        dimensionResults.set(key, result);
        errors.push(...result.errors);
      }
    }

    // Шаг 6: Сборка модели
    const builder = new ModelBuilder(this.options);
    const buildResult: BuildResult = builder.build(
      parseResult,
      splitResults,
      recognitionResults,
      dimensionResults,
      sourceFileName,
      fileSize,
      startTime
    );

    errors.push(...buildResult.errors);

    // Шаг 7: Сериализация в JSON
    const json = builder.serialize(buildResult.model);

    return {
      model: buildResult.model,
      json,
      errors,
      processingTime: Date.now() - startTime,
    };
  }

  /**
   * Загружает PDF по URL
   */
  async importPdfFromUrl(url: string): Promise<PdfImportResult> {
    const response = await fetch(url);
    const data = await response.arrayBuffer();
    const fileName = url.split('/').pop() || 'remote.pdf';
    return this.importPdf(data, fileName);
  }

  /**
   * Экспортирует модель в SVG
   */
  exportToSvg(model: Standardized2DModel, options?: SvgExportOptions): string {
    const exporter = new SvgExporter(options);
    return exporter.export(model);
  }

  /**
   * Экспортирует модель в DXF
   */
  exportToDxf(model: Standardized2DModel, options?: DxfExportOptions): string {
    const exporter = new DxfExporter(options);
    return exporter.export(model);
  }

  /**
   * Экспортирует модель во все поддерживаемые форматы
   */
  exportAll(model: Standardized2DModel, svgOptions?: SvgExportOptions, dxfOptions?: DxfExportOptions): ExportResult {
    const errors: ProcessingError[] = [];

    let svg: string | undefined;
    let dxf: string | undefined;

    try {
      svg = this.exportToSvg(model, svgOptions);
    } catch (err) {
      errors.push({
        code: 'SVG_EXPORT_ERROR',
        message: `SVG export failed: ${err instanceof Error ? err.message : String(err)}`,
        severity: 'error',
      });
    }

    try {
      dxf = this.exportToDxf(model, dxfOptions);
    } catch (err) {
      errors.push({
        code: 'DXF_EXPORT_ERROR',
        message: `DXF export failed: ${err instanceof Error ? err.message : String(err)}`,
        severity: 'error',
      });
    }

    return { svg, dxf, errors };
  }

  /**
   * Загружает модель из JSON строки
   */
  loadFromJson(json: string): Standardized2DModel {
    return JSON.parse(json) as Standardized2DModel;
  }

  /**
   * Сохраняет модель в файл (через Blob download)
   */
  downloadModel(model: Standardized2DModel, filename: string = 'standardized_2d_model.json'): void {
    const json = JSON.stringify(model, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Сохраняет SVG в файл
   */
  downloadSvg(svg: string, filename: string = 'drawing.svg'): void {
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Сохраняет DXF в файл
   */
  downloadDxf(dxf: string, filename: string = 'drawing.dxf'): void {
    const blob = new Blob([dxf], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// Синглтон для удобного доступа
export const pdfImport = new PdfImportModule();

export default PdfImportModule;