// ============================================================
// PDF Parser Module
// Загружает PDF, определяет тип контента (вектор/растр/смешанный),
// извлекает сырую геометрию и изображения со страниц
// ============================================================

import {
  PdfPage,
  PageContentType,
  GeometryElement,
  LineGeometry,
  RectangleGeometry,
  CircleGeometry,
  TextGeometry,
  ImageGeometry,
  Point2D,
  BoundingBox,
  ProcessingError,
  PdfImportOptions,
} from './types';

/** Результат парсинга PDF */
export interface PdfParseResult {
  pages: PdfPage[];
  errors: ProcessingError[];
  processingTime: number;
}

/** Константы операторов PDF (числовые коды из спецификации PDF) */
const PDF_OP = {
  save: 56,        // q
  restore: 57,     // Q
  transform: 58,   // cm
  setStrokeColor: 73,  // SC
  setFillColor: 74,    // sc
  setLineWidth: 63,    // w
  setStrokeGray: 64,   // G
  setFillGray: 65,     // g
  setStrokeRGBColor: 66,  // RG
  setFillRGBColor: 67,    // rg
  moveTo: 68,        // m
  lineTo: 69,        // l
  stroke: 70,        // S
  fill: 71,          // f
  fillStroke: 72,    // B
  rectangle: 76,     // re
  curveTo: 77,       // c
  beginText: 80,     // BT
  showText: 82,      // Tj
  endText: 83,       // ET
  paintImageXObject: 86,  // Do
  beginInlineImage: 87,   // BI
};

/**
 * Основной класс парсера PDF
 */
export class PdfParser {
  private options: Required<PdfImportOptions>;
  private pdfjs: any = null;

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
   * Ленивая инициализация pdfjs
   */
  private async ensurePdfjs(): Promise<any> {
    if (!this.pdfjs) {
      // Динамический импорт для совместимости с webpack/CRA
      this.pdfjs = await import('pdfjs-dist');
      // Настройка worker
      const workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${this.pdfjs.version}/pdf.worker.min.js`;
      this.pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    }
    return this.pdfjs;
  }

  /**
   * Загружает PDF из ArrayBuffer и парсит все страницы
   */
  async parse(data: ArrayBuffer): Promise<PdfParseResult> {
    const startTime = Date.now();
    const errors: ProcessingError[] = [];

    let pdf: any;
    try {
      const pdfjs = await this.ensurePdfjs();
      pdf = await pdfjs.getDocument({ data }).promise;
    } catch (err) {
      errors.push({
        code: 'PDF_LOAD_ERROR',
        message: `Failed to load PDF: ${err instanceof Error ? err.message : String(err)}`,
        severity: 'error',
      });
      return {
        pages: [],
        errors,
        processingTime: Date.now() - startTime,
      };
    }

    const pageCount = pdf.numPages;
    const pagesToProcess = this.options.pageNumbers.length > 0
      ? this.options.pageNumbers.filter(n => n >= 1 && n <= pageCount)
      : Array.from({ length: pageCount }, (_, i) => i + 1);

    const pages: PdfPage[] = [];

    for (const pageNum of pagesToProcess) {
      try {
        const page = await pdf.getPage(pageNum);
        const parsedPage = await this.parsePage(page, pageNum);
        pages.push(parsedPage);
      } catch (err) {
        errors.push({
          code: 'PAGE_PARSE_ERROR',
          message: `Failed to parse page ${pageNum}: ${err instanceof Error ? err.message : String(err)}`,
          severity: 'error',
          pageNumber: pageNum,
        });
      }
    }

    try {
      pdf.destroy();
    } catch {
      // ignore cleanup errors
    }

    return {
      pages,
      errors,
      processingTime: Date.now() - startTime,
    };
  }

  /**
   * Парсит одну страницу PDF
   */
  private async parsePage(page: any, pageNum: number): Promise<PdfPage> {
    const viewport = page.getViewport({ scale: 1 });
    const width = viewport.width;
    const height = viewport.height;
    const errors: ProcessingError[] = [];

    // Получаем операторы контента страницы
    const operators = await page.getOperatorList();
    const rawGeometry = this.extractGeometryFromOperators(operators, errors);

    // Определяем тип контента
    const contentType = this.detectContentType(operators, rawGeometry);

    // Если есть растровые изображения, извлекаем их
    let rasterImages: ImageGeometry[] = [];
    if (contentType === 'raster' || contentType === 'mixed') {
      rasterImages = await this.extractImages(page, viewport, errors);
    }

    const allGeometry = [...rawGeometry, ...rasterImages];

    return {
      pageNumber: pageNum,
      width,
      height,
      contentType,
      dpi: 72,
      drawings: [],
      rawGeometry: allGeometry,
      errors,
    };
  }

  /**
   * Извлекает геометрию из списка операторов PDF
   */
  private extractGeometryFromOperators(
    operators: any,
    errors: ProcessingError[]
  ): GeometryElement[] {
    const geometry: GeometryElement[] = [];
    const fnArray = operators.fnArray;
    const argsArray = operators.argsArray;

    let currentTransform = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    let currentColor = '#000000';
    let currentStrokeWidth = 1;
    let currentLayer = 'default';

    // Стек для сохранения/восстановления состояний
    const stateStack: Array<typeof currentTransform> = [];

    // Текущий путь для построения линий
    let currentPath: Point2D[] = [];

    for (let i = 0; i < fnArray.length; i++) {
      const op = fnArray[i];
      const args = argsArray[i];

      try {
        switch (op) {
          case PDF_OP.save:
            stateStack.push({ ...currentTransform });
            break;

          case PDF_OP.restore:
            if (stateStack.length > 0) {
              currentTransform = stateStack.pop()!;
            }
            break;

          case PDF_OP.transform: {
            const [a, b, c, d, e, f] = args;
            currentTransform = this.combineTransforms(currentTransform, { a, b, c, d, e, f });
            break;
          }

          case PDF_OP.setStrokeColor:
          case PDF_OP.setFillColor: {
            const color = this.parseColor(args);
            if (color) currentColor = color;
            break;
          }

          case PDF_OP.setLineWidth:
            currentStrokeWidth = args[0] || 1;
            break;

          case PDF_OP.setStrokeGray:
            currentColor = this.grayToColor(args[0]);
            break;

          case PDF_OP.setStrokeRGBColor:
            currentColor = this.rgbToColor(args[0], args[1], args[2]);
            break;

          case PDF_OP.moveTo: {
            const [x, y] = args;
            currentPath = [this.applyTransform({ x, y }, currentTransform)];
            break;
          }

          case PDF_OP.lineTo: {
            const [x, y] = args;
            const point = this.applyTransform({ x, y }, currentTransform);
            currentPath.push(point);
            break;
          }

          case PDF_OP.stroke:
          case PDF_OP.fillStroke: {
            // Создаем линии из текущего пути
            for (let k = 0; k < currentPath.length - 1; k++) {
              geometry.push({
                id: `line_${geometry.length}`,
                type: 'line',
                layer: currentLayer,
                color: currentColor,
                strokeWidth: currentStrokeWidth,
                start: currentPath[k],
                end: currentPath[k + 1],
                transform: currentTransform,
                confidence: 'high',
              } as LineGeometry);
            }
            currentPath = [];
            break;
          }

          case PDF_OP.rectangle: {
            const [x, y, w, h] = args;
            const p1 = this.applyTransform({ x: x as number, y: y as number }, currentTransform);
            const p2 = this.applyTransform({ x: (x as number) + (w as number), y: (y as number) + (h as number) }, currentTransform);

            geometry.push({
              id: `rect_${geometry.length}`,
              type: 'rectangle',
              layer: currentLayer,
              color: currentColor,
              strokeWidth: currentStrokeWidth,
              x: Math.min(p1.x, p2.x),
              y: Math.min(p1.y, p2.y),
              width: Math.abs(p2.x - p1.x),
              height: Math.abs(p2.y - p1.y),
              transform: currentTransform,
              confidence: 'high',
            } as RectangleGeometry);
            break;
          }

          case PDF_OP.curveTo: {
            // Для кривых Безье добавляем последнюю точку как line
            const curveArgs = args;
            const lastPoint = this.applyTransform(
              { x: curveArgs[curveArgs.length - 2], y: curveArgs[curveArgs.length - 1] },
              currentTransform
            );
            currentPath.push(lastPoint);
            break;
          }

          case PDF_OP.beginText:
            break;

          case PDF_OP.showText: {
            const text = this.extractText(args);
            if (text) {
              geometry.push({
                id: `text_${geometry.length}`,
                type: 'text',
                layer: currentLayer,
                color: currentColor,
                text: text.text,
                position: this.applyTransform(text.position, currentTransform),
                fontSize: text.fontSize,
                fontFamily: text.fontFamily,
                transform: currentTransform,
                confidence: 'high',
              } as TextGeometry);
            }
            break;
          }

          case PDF_OP.endText:
            break;

          case PDF_OP.paintImageXObject:
          case PDF_OP.beginInlineImage:
            // Изображения обрабатываются отдельно
            break;
        }
      } catch (err) {
        errors.push({
          code: 'OP_EXTRACT_ERROR',
          message: `Error extracting operator ${op} at index ${i}: ${err instanceof Error ? err.message : String(err)}`,
          severity: 'warning',
        });
      }
    }

    return geometry;
  }

  /**
   * Извлекает текст из операторов показа текста
   */
  private extractText(args: any[]): { text: string; position: Point2D; fontSize: number; fontFamily?: string } | null {
    if (!args || args.length === 0) return null;

    let text = '';
    const position: Point2D = { x: 0, y: 0 };
    const fontSize = 12;

    for (const arg of args) {
      if (typeof arg === 'string') {
        text += arg;
      } else if (Array.isArray(arg)) {
        for (const item of arg) {
          if (typeof item === 'string') {
            text += item;
          }
        }
      }
    }

    if (!text.trim()) return null;

    return { text: text.trim(), position, fontSize, fontFamily: undefined };
  }

  /**
   * Извлекает растровые изображения со страницы
   */
  private async extractImages(
    page: any,
    viewport: any,
    errors: ProcessingError[]
  ): Promise<ImageGeometry[]> {
    const images: ImageGeometry[] = [];

    try {
      const operatorList = await page.getOperatorList();
      const fnArray = operatorList.fnArray;
      const argsArray = operatorList.argsArray;

      for (let i = 0; i < fnArray.length; i++) {
        if (fnArray[i] === PDF_OP.paintImageXObject) {
          const [name, x, y, w, h] = argsArray[i];
          images.push({
            id: `img_${images.length}`,
            type: 'image',
            layer: 'default',
            x: x || 0,
            y: y || 0,
            width: w || 100,
            height: h || 100,
            imageUrl: name,
            dpi: this.options.rasterDpi,
            confidence: 'medium',
          });
        }
      }
    } catch (err) {
      errors.push({
        code: 'IMAGE_EXTRACT_ERROR',
        message: `Failed to extract images: ${err instanceof Error ? err.message : String(err)}`,
        severity: 'warning',
      });
    }

    return images;
  }

  /**
   * Определяет тип контента страницы
   */
  private detectContentType(operators: any, geometry: GeometryElement[]): PageContentType {
    const fnArray = operators.fnArray;
    let vectorOps = 0;
    let imageOps = 0;
    let textOps = 0;

    for (let i = 0; i < fnArray.length; i++) {
      const op = fnArray[i];
      if (op === PDF_OP.stroke || op === PDF_OP.fill || op === PDF_OP.fillStroke ||
          op === PDF_OP.rectangle || op === PDF_OP.curveTo ||
          op === PDF_OP.lineTo || op === PDF_OP.moveTo) {
        vectorOps++;
      }
      if (op === PDF_OP.paintImageXObject || op === PDF_OP.beginInlineImage) {
        imageOps++;
      }
      if (op === PDF_OP.showText) {
        textOps++;
      }
    }

    const totalOps = fnArray.length;
    if (totalOps === 0) return 'unknown';

    const vectorRatio = vectorOps / totalOps;
    const imageRatio = imageOps / totalOps;

    if (imageRatio > 0.5) return 'raster';
    if (vectorRatio > 0.3 && imageRatio > 0.1) return 'mixed';
    if (vectorRatio > 0.1) return 'vector';
    return 'unknown';
  }

  // ---- Вспомогательные методы ----

  private combineTransforms(
    t1: { a: number; b: number; c: number; d: number; e: number; f: number },
    t2: { a: number; b: number; c: number; d: number; e: number; f: number }
  ) {
    return {
      a: t1.a * t2.a + t1.b * t2.c,
      b: t1.a * t2.b + t1.b * t2.d,
      c: t1.c * t2.a + t1.d * t2.c,
      d: t1.c * t2.b + t1.d * t2.d,
      e: t1.e * t2.a + t1.f * t2.c + t2.e,
      f: t1.e * t2.b + t1.f * t2.d + t2.f,
    };
  }

  private applyTransform(point: Point2D, transform: { a: number; b: number; c: number; d: number; e: number; f: number }): Point2D {
    return {
      x: point.x * transform.a + point.y * transform.c + transform.e,
      y: point.x * transform.b + point.y * transform.d + transform.f,
    };
  }

  private parseColor(args: any[]): string | null {
    if (!args || args.length === 0) return null;
    if (args.length === 1) return this.grayToColor(args[0]);
    if (args.length === 3) return this.rgbToColor(args[0], args[1], args[2]);
    if (args.length === 4) {
      return this.cmykToColor(args[0], args[1], args[2], args[3]);
    }
    return null;
  }

  private grayToColor(gray: number): string {
    const v = Math.round(gray * 255);
    return `#${v.toString(16).padStart(2, '0').repeat(3)}`;
  }

  private rgbToColor(r: number, g: number, b: number): string {
    const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  private cmykToColor(c: number, m: number, y: number, k: number): string {
    const r = Math.round(255 * (1 - c) * (1 - k));
    const g = Math.round(255 * (1 - m) * (1 - k));
    const b = Math.round(255 * (1 - y) * (1 - k));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
}

export default PdfParser;