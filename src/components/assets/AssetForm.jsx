import { useState } from "react";
import StatusBadge from "../common/StatusBadge";
import { getErrorMessage } from "../../utils/apiError";
import { getSpecsError, mergeSpecs, specsToPayload } from "../../utils/specs";

const EMPTY = {
  assetCode: "",
  name: "",
  description: "",
  serialNumber: "",
  categoryId: "",
  purchaseDate: "",
  purchasePrice: "",
  warrantyExpiryDate: "",
  vendor: "",
  location: "",
};

function toForm(asset) {
  if (!asset) return EMPTY;
  return {
    assetCode: asset.assetCode || "",
    name: asset.name || "",
    description: asset.description || "",
    serialNumber: asset.serialNumber || "",
    categoryId: asset.category?.id ? String(asset.category.id) : "",
    purchaseDate: asset.purchaseDate || "",
    purchasePrice: asset.purchasePrice ?? "",
    warrantyExpiryDate: asset.warrantyExpiryDate || "",
    vendor: asset.vendor || "",
    location: asset.location || "",
  };
}

/** Placeholder examples so people know the expected format. */
const EXAMPLES = {
  "processor (cpu)": "Intel Core i5-1235U", processor: "Snapdragon 8 Gen 1", ram: "16 GB DDR4",
  storage: "512 GB NVMe SSD", "graphics (gpu)": "Intel Iris Xe", screen: '14" FHD 1920x1080',
  "operating system": "Windows 11 Pro", battery: "54 Wh", ports: "2x USB-C, HDMI",
  "screen size": '24"', resolution: "1920x1080", "plate number": "YGN 5L-2834", "model year": "2019",
  engine: "1.5L petrol", "fuel type": "Petrol", odometer: "86,400 km", colour: "Black",
  material: "Mesh / aluminium", dimensions: "120 x 60 x 75 cm", imei: "35 209 900 176148 1",
};
const exampleFor = (label) => EXAMPLES[label.trim().toLowerCase()] || "...";

/**
 * Create / edit an asset.
 * The status is not editable here: it is set by the workflows
 * (assign, damage, maintenance). Retiring has its own action on the asset page.
 * Parent should pass key={asset?.id ?? "new"} so the form resets when switching assets.
 */
const AssetForm = ({ initialData, categories, onSubmit, onCancel, loading = false }) => {
  const [form, setForm] = useState(() => toForm(initialData));
  const [error, setError] = useState("");

  const fieldsOf = (categoryId) =>
    categories.find((c) => String(c.id) === String(categoryId))?.specFields || [];

  const [specRows, setSpecRows] = useState(() =>
    mergeSpecs(fieldsOf(initialData?.category?.id), initialData?.specifications || [])
  );

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const changeCategory = (e) => {
    change(e);
    // New category -> its fields; keep anything already typed (unused old fields become extra details).
    setSpecRows((rows) =>
      mergeSpecs(fieldsOf(e.target.value), rows.filter((r) => r.value.trim() || !r.fixed))
    );
  };

  const setSpec = (index, patch) =>
    setSpecRows((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.assetCode.trim()) return setError("Asset code is required.");
    if (!form.name.trim()) return setError("Asset name is required.");
    if (!form.categoryId) return setError("Category is required.");
    if (form.purchasePrice !== "" && Number(form.purchasePrice) < 0) {
      return setError("Purchase price cannot be negative.");
    }
    if (form.purchaseDate && form.warrantyExpiryDate && form.warrantyExpiryDate < form.purchaseDate) {
      return setError("Warranty expiry cannot be before the purchase date.");
    }
    const specsError = getSpecsError(specRows);
    if (specsError) return setError(specsError);

    const blank = (v) => (v.trim() === "" ? null : v.trim());
    try {
      await onSubmit({
        assetCode: form.assetCode.trim(),
        name: form.name.trim(),
        description: blank(form.description),
        serialNumber: blank(form.serialNumber),
        categoryId: Number(form.categoryId),
        purchaseDate: form.purchaseDate || null,
        purchasePrice: form.purchasePrice === "" ? null : Number(form.purchasePrice),
        warrantyExpiryDate: form.warrantyExpiryDate || null,
        vendor: blank(form.vendor),
        location: blank(form.location),
        specifications: specsToPayload(specRows),
        // unchanged status (the server rejects manual workflow statuses)
        status: initialData?.status || "AVAILABLE",
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save asset."));
    }
  };

  const field = (name, label, props = {}) => (
    <div className={props.col || "col-md-6"}>
      <label className="form-label" htmlFor={`asset-${name}`}>{label}</label>
      <input id={`asset-${name}`} name={name} className="form-control" value={form[name]}
             onChange={change} disabled={loading} {...props.input} />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="row g-3">
        {field("assetCode", "Asset code *", { input: { maxLength: 50, placeholder: "LAP-0010" } })}
        {field("name", "Name *", { input: { maxLength: 150 } })}

        <div className="col-md-6">
          <label className="form-label" htmlFor="asset-categoryId">Category *</label>
          <select id="asset-categoryId" name="categoryId" className="form-select" value={form.categoryId}
                  onChange={changeCategory} disabled={loading}>
            <option value="">-- Select category --</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {field("serialNumber", "Serial number", { input: { maxLength: 100 } })}

        {field("purchaseDate", "Purchase date", { col: "col-md-4", input: { type: "date" } })}
        {field("purchasePrice", "Purchase price (USD)", {
          col: "col-md-4", input: { type: "number", min: 0, step: "0.01" },
        })}
        {field("warrantyExpiryDate", "Warranty until", { col: "col-md-4", input: { type: "date" } })}

        {field("vendor", "Vendor", { input: { maxLength: 150 } })}
        {field("location", "Location", { input: { maxLength: 255, placeholder: "HQ Floor 3 - IT" } })}

        <div className="col-12">
          <label className="form-label" htmlFor="asset-description">Description</label>
          <textarea id="asset-description" name="description" className="form-control" rows="3"
                    maxLength={1000} value={form.description} onChange={change} disabled={loading} />
        </div>

        {/* ---------------- technical details ---------------- */}
        <div className="col-12">
          <div className="border rounded-3 p-3 bg-light-subtle">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0"><i className="bi bi-cpu me-2"></i>Specifications</h6>
              <button type="button" className="btn btn-sm btn-outline-primary" disabled={loading}
                      onClick={() => setSpecRows((rows) => [...rows, { label: "", value: "", fixed: false }])}>
                <i className="bi bi-plus-lg me-1"></i> Add detail
              </button>
            </div>

            {!form.categoryId && specRows.length === 0 && (
              <div className="small text-muted">Choose a category to see its specification fields.</div>
            )}
            {form.categoryId && specRows.length === 0 && (
              <div className="small text-muted">
                This category has no specification fields yet. Add them on the Categories page,
                or use &quot;Add detail&quot;.
              </div>
            )}

            {specRows.map((row, i) => (
              <div className="row g-2 mb-2 align-items-center" key={i}>
                <div className="col-md-4">
                  {row.fixed ? (
                    <label className="form-label mb-0 small fw-semibold" htmlFor={`spec-${i}`}>{row.label}</label>
                  ) : (
                    <input className="form-control form-control-sm" placeholder="Detail name (e.g. Colour)"
                           value={row.label} maxLength={60} disabled={loading}
                           aria-label={`Detail ${i + 1} name`}
                           onChange={(e) => setSpec(i, { label: e.target.value })} />
                  )}
                </div>
                <div className={row.fixed ? "col-md-8" : "col-md-7"}>
                  <input id={`spec-${i}`} className="form-control form-control-sm" value={row.value}
                         maxLength={255} disabled={loading}
                         placeholder={row.fixed ? `e.g. ${exampleFor(row.label)}` : "Value"}
                         aria-label={row.fixed ? row.label : `Detail ${i + 1} value`}
                         onChange={(e) => setSpec(i, { value: e.target.value })} />
                </div>
                {!row.fixed && (
                  <div className="col-md-1 text-end">
                    <button type="button" className="btn btn-sm btn-outline-danger" disabled={loading}
                            aria-label={`Remove detail ${row.label || i + 1}`}
                            onClick={() => setSpecRows((rows) => rows.filter((_, j) => j !== i))}>
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                )}
              </div>
            ))}
            {specRows.length > 0 && (
              <div className="form-text">Empty fields are not saved.</div>
            )}
          </div>
        </div>

        {initialData && (
          <div className="col-12 small text-muted">
            Current status: <StatusBadge value={initialData.status} /> - status changes come from
            assignments, damage reports and maintenance.
          </div>
        )}
      </div>

      <div className="d-flex gap-2 mt-4">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Saving..." : initialData ? "Save changes" : "Create asset"}
        </button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
      </div>
    </form>
  );
};

export default AssetForm;
