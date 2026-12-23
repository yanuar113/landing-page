import React from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  keyExtractor: (row: T) => string;
  activeRowId?: string | null;
  emptyMessage?: string;
  footerText?: string;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  activeRowId,
  emptyMessage = 'Belum ada data.',
  footerText,
}: DataTableProps<T>) {
  return (
    <div className="bg-white rounded-[18px] overflow-hidden shadow-xs border border-[#E3E6F7]/70">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[680px]">
          <thead>
            <tr className="bg-[#F6F7FE] border-b border-[#E3E6F7] text-[11px] tracking-[0.16em] uppercase text-[#6b7094] font-heading">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3.5 px-5 font-semibold ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-12 px-5 text-center text-sm text-[#6b7094]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => {
                const id = keyExtractor(row);
                const isHighlighted = activeRowId === id;
                return (
                  <tr
                    key={id}
                    className={`border-b border-[#E3E6F7] last:border-b-0 text-sm transition-colors ${
                      isHighlighted ? 'bg-[#F0F3FF]' : 'hover:bg-[#F6F7FE]'
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-3.5 px-5 align-middle ${col.className || ''}`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {footerText && (
        <div className="px-5 py-3.5 text-[13px] text-[#6b7094] border-t border-[#E3E6F7]">
          {footerText}
        </div>
      )}
    </div>
  );
}
