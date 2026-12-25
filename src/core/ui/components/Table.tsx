import React, { useState } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Download, Copy, Check } from 'lucide-react';
import { exportToCsv, copyTableToClipboard, ExportColumn } from '@core/utils/exportUtils';

export interface Column<T> {
  header: string | React.ReactNode;
  accessor: (item: T) => React.ReactNode;
  rawAccessor?: (item: T) => string | number | null | undefined;
  align?: 'left' | 'center' | 'right';
  className?: string;
  width?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string | number;
  onRowClick?: (item: T) => void;
  className?: string;
  dense?: boolean;
  title?: string;
  exportable?: boolean | string;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  className,
  dense = false,
  title,
  exportable = false,
}: TableProps<T>) {
  const [copied, setCopied] = useState(false);

  const exportCols: ExportColumn<T>[] = columns.map((col) => ({
    header: typeof col.header === 'string' ? col.header : 'Columna',
    accessor: (item: T) => {
      if (col.rawAccessor) return col.rawAccessor(item);
      const val = col.accessor(item);
      if (typeof val === 'string' || typeof val === 'number') return val;
      return '';
    },
  }));

  const handleExportCsv = () => {
    const filename = typeof exportable === 'string' ? exportable : title || 'tabla_financiera';
    exportToCsv(filename, exportCols, data);
  };

  const handleCopy = async () => {
    const success = await copyTableToClipboard(exportCols, data);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={twMerge(
        'w-full rounded-2xl border border-line bg-card overflow-hidden',
        className
      )}
    >
      {/* Optional Table Header with Title and Export Actions */}
      {(title || exportable) && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-sunken border-b border-line">
          {title ? (
            <h3 className="font-semibold text-xs sm:text-sm text-ink">
              {title}
            </h3>
          ) : (
            <div />
          )}

          {exportable && data.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleCopy}
                title="Copiar datos al portapapeles"
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-muted hover:text-brand bg-card border border-line hover:border-brand/30 rounded-lg transition-colors"
              >
                {copied ? <Check size={12} className="text-brand" /> : <Copy size={12} />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>

              <button
                onClick={handleExportCsv}
                title="Descargar tabla en formato CSV (Excel)"
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-brand bg-brand/10 hover:bg-brand/10 border border-brand/30 rounded-lg transition-colors"
              >
                <Download size={12} />
                <span>CSV</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-sunken border-b border-line">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{ width: col.width }}
                  className={clsx(
                    'text-[11px] sm:text-xs font-semibold text-faint select-none',
                    dense ? 'py-2 px-3' : 'py-3 px-3 sm:px-4',
                    col.align === 'right' && 'text-right whitespace-nowrap',
                    col.align === 'center' && 'text-center',
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-xs text-ink">
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center py-8 text-faint text-xs"
                >
                  No se encontraron registros disponibles.
                </td>
              </tr>
            ) : (
              data.map((item, rowIdx) => (
                <tr
                  key={keyExtractor(item, rowIdx)}
                  onClick={() => onRowClick && onRowClick(item)}
                  className={clsx(
                    'transition-all duration-150',
                    onRowClick
                      ? 'cursor-pointer hover:bg-sunken'
                      : 'hover:bg-card'
                  )}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={clsx(
                        dense ? 'py-2 px-3' : 'py-3 px-3 sm:px-4',
                        col.align === 'right' && 'text-right num whitespace-nowrap',
                        col.align === 'center' && 'text-center',
                        col.className
                      )}
                    >
                      {col.accessor(item)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
