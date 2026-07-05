// ============================================================
// PDF Import Button Component
// React-компонент для интеграции с существующим приложением
// Добавляет кнопку импорта PDF в интерфейс
// ============================================================

import React, { useCallback, useRef, useState } from 'react';
import { PdfImportModule, PdfImportResult } from './index';
import { Standardized2DModel } from './types';

interface PdfImportButtonProps {
  /** Callback после успешного импорта */
  onImportComplete?: (result: PdfImportResult) => void;
  /** Callback для загрузки модели в редактор */
  onModelLoaded?: (model: Standardized2DModel) => void;
  /** Размер кнопки */
  size?: 'small' | 'medium' | 'large';
  /** Дополнительные CSS классы */
  className?: string;
}

/**
 * Кнопка импорта PDF с диалогом выбора файла
 */
export const PdfImportButton: React.FC<PdfImportButtonProps> = ({
  onImportComplete,
  onModelLoaded,
  size = 'medium',
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Проверка расширения
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Пожалуйста, выберите PDF файл');
      return;
    }

    setImporting(true);
    setProgress('Загрузка PDF...');
    setError(null);

    try {
      const module = new PdfImportModule({
        rasterDpi: 300,
        autoScale: true,
        splitDrawings: true,
        recognizeSemantics: true,
        ocrLanguage: 'eng+rus',
      });

      setProgress('Парсинг PDF...');
      const result = await module.importPdf(file);

      if (result.errors.length > 0) {
        console.warn('Import warnings/errors:', result.errors);
      }

      setProgress('Готово!');
      onImportComplete?.(result);
      onModelLoaded?.(result.model);

      // Автоматически скачиваем JSON
      module.downloadModel(result.model, file.name.replace('.pdf', '_standardized_2d_model.json'));

    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(`Ошибка импорта: ${message}`);
      console.error('PDF import failed:', err);
    } finally {
      setImporting(false);
      setProgress('');
      // Сброс input для повторного выбора того же файла
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onImportComplete, onModelLoaded]);

  const sizeClass = `pdf-import-btn-${size}`;

  return (
    <div className={`pdf-import-container ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      <button
        className={`pdf-import-btn ${sizeClass}`}
        onClick={handleClick}
        disabled={importing}
        title="Импортировать PDF чертеж"
      >
        {importing ? (
          <span className="pdf-import-spinner">
            {progress || 'Импорт...'}
          </span>
        ) : (
          <span className="pdf-import-label">
            📄 Импорт PDF
          </span>
        )}
      </button>
      {error && (
        <div className="pdf-import-error">
          {error}
        </div>
      )}
    </div>
  );
};

/**
 * Хук для использования модуля импорта PDF
 */
export function usePdfImport() {
  const moduleRef = useRef(new PdfImportModule());
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<PdfImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const importPdf = useCallback(async (file: File) => {
    setImporting(true);
    setError(null);
    setResult(null);

    try {
      const res = await moduleRef.current.importPdf(file);
      setResult(res);
      return res;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      throw err;
    } finally {
      setImporting(false);
    }
  }, []);

  const exportToSvg = useCallback((model: Standardized2DModel, options?: any) => {
    return moduleRef.current.exportToSvg(model, options);
  }, []);

  const exportToDxf = useCallback((model: Standardized2DModel, options?: any) => {
    return moduleRef.current.exportToDxf(model, options);
  }, []);

  const downloadModel = useCallback((model: Standardized2DModel, filename?: string) => {
    moduleRef.current.downloadModel(model, filename);
  }, []);

  const downloadSvg = useCallback((svg: string, filename?: string) => {
    moduleRef.current.downloadSvg(svg, filename);
  }, []);

  const downloadDxf = useCallback((dxf: string, filename?: string) => {
    moduleRef.current.downloadDxf(dxf, filename);
  }, []);

  return {
    importPdf,
    exportToSvg,
    exportToDxf,
    downloadModel,
    downloadSvg,
    downloadDxf,
    importing,
    result,
    error,
  };
}

export default PdfImportButton;