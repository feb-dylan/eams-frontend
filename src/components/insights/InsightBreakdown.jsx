import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { insightsApi } from "../../services/featureApi";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate, formatMoney } from "../../utils/format";

/** Which section of the "How it works" page explains each card. */
const HELP_ANCHOR = {
  "book-value": "book-value",
  "repair-spend": "repair-spend",
  "money-at-risk": "money-at-risk",
  "purchases-avoided": "purchases-avoided",
};

const formatCell = (value, type) => {
  if (value === null || value === undefined || value === "") return "-";
  if (type === "money") return formatMoney(value);
  if (type === "date") return formatDate(value);
  return value;
};

/**
 * "Why is this number?" - the real rows behind one Insights card.
 * The total comes from the server, calculated exactly like the card.
 */
const InsightBreakdown = ({ metric, onClose }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // The parent gives each card its own key, so a new card starts with empty state.
  useEffect(() => {
    insightsApi
      .breakdown(metric)
      .then(setData)
      .catch((err) => setError(getErrorMessage(err, "Failed to load the details.")));
  }, [metric]);

  return (
    <div className="card border-0 shadow-sm mb-4 border-start border-primary border-4">
      <div className="card-header bg-white d-flex justify-content-between align-items-start gap-2">
        <div>
          <h5 className="mb-1">{data?.title || "Details"}</h5>
          {data && <div className="small text-muted">{data.formula}</div>}
        </div>
        <button type="button" className="btn-close" aria-label="Close details" onClick={onClose}></button>
      </div>

      {error && <div className="card-body"><div className="alert alert-danger mb-0">{error}</div></div>}
      {!data && !error && <div className="card-body text-muted">Loading...</div>}

      {data && (
        <>
          {data.rows.length === 0 ? (
            <div className="card-body text-muted">No data yet, so the total is {formatMoney(data.total)}.</div>
          ) : (
            <div className="table-responsive" style={{ maxHeight: 420 }}>
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light" style={{ position: "sticky", top: 0 }}>
                  <tr>
                    {data.columns.map((c) => (
                      <th key={c.key} className={c.type === "money" || c.type === "number" ? "text-end" : ""}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, i) => (
                    <tr key={`${row.assetId}-${i}`}>
                      {data.columns.map((c) => (
                        <td key={c.key} className={c.type === "money" || c.type === "number" ? "text-end" : ""}>
                          {c.key === "assetCode" ? (
                            <>
                              <Link to={`/assets/${row.assetId}`}><strong>{row.assetCode}</strong></Link>
                              <div className="small text-muted">{row.assetName}</div>
                            </>
                          ) : (
                            formatCell(row[c.key], c.type)
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="table-primary fw-bold">
                    <td colSpan={data.columns.length - 1}>Total ({data.rows.length} rows) = the number on the card</td>
                    <td className="text-end">{formatMoney(data.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <div className="card-footer bg-white small">
            <Link to={`/help#${HELP_ANCHOR[metric]}`}>
              <i className="bi bi-question-circle me-1"></i>How is this calculated? (all formulas)
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default InsightBreakdown;
