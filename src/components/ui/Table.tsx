import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Cột số (giá, tồn kho): căn phải + chữ số đều nhau. */
  numeric?: boolean;
  /** Class thêm cho ô (vd độ rộng cột). */
  className?: string;
  render: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  /** Có truyền → hàng bấm được (con trỏ tay + hover). */
  onRowClick?: (row: T) => void;
}

/**
 * Bảng dùng chung. Chỉ lo phần hiển thị dữ liệu;
 * trạng thái loading / rỗng do page xử lý bằng <Loading /> và <EmptyState />.
 */
export function Table<T>({ columns, rows, getRowKey, onRowClick }: TableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={`${col.numeric ? "num" : ""} ${col.className ?? ""}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={getRowKey(row)}
              className={onRowClick ? "is-clickable" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <td key={col.key} className={`${col.numeric ? "num" : ""} ${col.className ?? ""}`}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}