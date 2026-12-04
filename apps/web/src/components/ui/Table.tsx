import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

export interface Column<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Right-align numbers so digits line up (with tabular numerals). */
  numeric?: boolean;
}

interface TableProps<Row> {
  /** Visible caption — names the table for everyone, including screen readers. */
  caption: ReactNode;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  empty?: ReactNode;
}

/**
 * Semantic data table. On narrow screens it scrolls horizontally inside a focusable,
 * labelled region instead of breaking the page width (WCAG 1.4.10 exception for data tables).
 */
export function Table<Row>({ caption, columns, rows, rowKey, empty }: TableProps<Row>) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className="rounded-lg border border-border bg-surface">
      <div
        role="region"
        aria-label={typeof caption === 'string' ? caption : undefined}
        tabIndex={0}
        // `relative` makes this the containing block for visually hidden (absolutely
        // positioned) cell content, which would otherwise escape the scroll area and widen the page.
        className="relative overflow-x-auto"
      >
        <table className="w-full border-collapse text-body-sm">
          <caption className="px-4 pt-4 pb-2 text-left text-h3 text-navy">{caption}</caption>
          <thead>
            <tr className="border-b border-border">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-caption whitespace-nowrap text-text-secondary uppercase',
                    c.numeric ? 'text-right' : 'text-left',
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-border last:border-0 hover:bg-background"
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn('px-4 py-3 text-text', c.numeric && 'numeric text-right')}
                  >
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
