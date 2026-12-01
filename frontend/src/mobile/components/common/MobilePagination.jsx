
import "../../styles/MobilePagination.css";

export default function MobilePagination({
  totalRecords,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(totalRecords / pageSize)
  );

  const firstRecord =
    totalRecords === 0
      ? 0
      : (currentPage - 1) * pageSize + 1;

  const lastRecord = Math.min(
    currentPage * pageSize,
    totalRecords
  );

  return (
    <div className="mobile-pagination">
      <div className="mobile-pagination-info">
        <span>
          Showing {firstRecord}–{lastRecord} of {totalRecords}
        </span>

        <label className="mobile-pagination-page-size">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(event) =>
              onPageSizeChange(Number(event.target.value))
            }
            aria-label="Rows per page"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>

      <div className="mobile-pagination-controls">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          Previous
        </button>

        <strong>
          {currentPage} / {totalPages}
        </strong>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}
