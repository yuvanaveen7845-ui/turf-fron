import React, { useState } from "react";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import { TableSkeleton } from "./Skeleton";
import { EmptyState } from "./EmptyState";

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  searchPlaceholder?: string;
  searchableKey?: keyof T | ((item: T) => string);
  emptyTitle?: string;
  emptyDescription?: string;
  onEmptyAction?: () => void;
  emptyActionText?: string;
  pageSize?: number;
  headerActions?: React.ReactNode;
}

function getRecordValue<T>(item: T, key: string): unknown {
  if (typeof item === "object" && item !== null && key in item) {
    return (item as Record<string, unknown>)[key];
  }
  return undefined;
}

function compareUnknownValues(aVal: unknown, bVal: unknown): number {
  if (aVal === bVal) return 0;
  if (aVal == null) return 1;
  if (bVal == null) return -1;
  if (typeof aVal === "number" && typeof bVal === "number") {
    return aVal - bVal;
  }
  return String(aVal).localeCompare(String(bVal), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function formatCellValue(rawValue: unknown): React.ReactNode {
  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return "—";
  }
  if (
    typeof rawValue === "string" ||
    typeof rawValue === "number" ||
    React.isValidElement(rawValue)
  ) {
    return rawValue;
  }
  return String(rawValue);
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  searchPlaceholder = "Search records...",
  searchableKey,
  emptyTitle = "No records found",
  emptyDescription = "There are currently no items matching your criteria.",
  onEmptyAction,
  emptyActionText,
  pageSize = 10,
  headerActions,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Safe Data Guard
  const safeData = Array.isArray(data) ? data : [];

  // Filter
  const filteredData = React.useMemo(() => {
    if (!searchTerm.trim() || !searchableKey) return safeData;
    return safeData.filter((item) => {
      const val =
        typeof searchableKey === "function"
          ? searchableKey(item)
          : String(item[searchableKey] || "");
      return val.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [safeData, searchTerm, searchableKey]);

  // Sort
  const sortedData = React.useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const res = compareUnknownValues(
        getRecordValue(a, sortKey),
        getRecordValue(b, sortKey)
      );
      return sortDirection === "asc" ? res : -res;
    });
  }, [filteredData, sortKey, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedData = React.useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safeCurrentPage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Top Action & Search Bar */}
      {(searchableKey || headerActions) && (
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#F8FAFC]/50">
          {searchableKey && (
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full min-h-[44px] md:min-h-0 pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-500 focus:border-[#047857] focus:ring-2 focus:ring-emerald-600/20 focus-visible:outline-none transition-all"
              />
            </div>
          )}

          {headerActions && (
            <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
              {headerActions}
            </div>
          )}
        </div>
      )}

      {/* Table Container */}
      <div className="overflow-x-auto min-h-[220px]">
        {isLoading ? (
          <TableSkeleton rows={pageSize > 5 ? 5 : pageSize} cols={columns.length} />
        ) : paginatedData.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionText={emptyActionText}
            onAction={onEmptyAction}
          />
        ) : (
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    aria-sort={
                      col.sortable
                        ? sortKey === col.key
                          ? sortDirection === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                        : undefined
                    }
                    className={`py-3.5 px-4 ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    } ${col.className || ""}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="min-h-[44px] md:min-h-0 inline-flex items-center gap-1 hover:text-slate-950 transition cursor-pointer"
                      >
                        <span>{col.header}</span>
                        <ArrowUpDown
                          className="w-3 h-3 text-slate-500"
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      <span>{col.header}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {paginatedData.map((item) => (
                <tr
                  key={keyExtractor(item)}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-3.5 px-4 ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                          ? "text-center"
                          : "text-left"
                      } ${col.className || ""}`}
                    >
                      {col.render
                        ? col.render(item)
                        : formatCellValue(getRecordValue(item, col.key))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      {!isLoading && sortedData.length > pageSize && (
        <div className="px-4 py-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 bg-[#F8FAFC]/50">
          <div>
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {(safeCurrentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-slate-800">
              {Math.min(safeCurrentPage * pageSize, sortedData.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {sortedData.length}
            </span>{" "}
            records
          </div>

          <div className="flex items-center gap-1.5 sm:mr-16">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-w-[44px] min-h-[44px] md:min-w-[34px] md:min-h-[34px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              title="Previous page"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-bold text-slate-800 px-2 min-w-[3rem] text-center">
              {safeCurrentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-w-[44px] min-h-[44px] md:min-w-[34px] md:min-h-[34px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              title="Next page"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
