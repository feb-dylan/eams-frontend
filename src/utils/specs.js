/**
 * Asset specifications ("technical details").
 *
 * Each category lists the spec fields its assets should fill in
 * (category.specFields, e.g. Laptop -> CPU, RAM, Storage ...).
 * Each asset stores [{ label, value }] (asset.specifications).
 */

/** Suggested spec fields, picked by a keyword in the category name. */
export const SPEC_PRESETS = [
  {
    match: /laptop|notebook|computer|desktop|pc\b|workstation|macbook/i,
    fields: ["Processor (CPU)", "RAM", "Storage", "Graphics (GPU)", "Screen", "Operating system", "Battery", "Ports"],
  },
  { match: /monitor|display|screen/i, fields: ["Screen size", "Resolution", "Panel type", "Refresh rate", "Ports"] },
  { match: /printer|scanner|copier/i, fields: ["Type", "Colour", "Print speed", "Duplex", "Connectivity", "Paper size"] },
  { match: /phone|mobile|tablet|ipad/i, fields: ["Processor", "RAM", "Storage", "Screen", "Operating system", "IMEI", "SIM"] },
  { match: /projector/i, fields: ["Brightness", "Resolution", "Projection type", "Lamp life", "Inputs"] },
  { match: /network|router|switch|access point|firewall|wifi/i, fields: ["Device type", "Ports", "Wi-Fi standard", "Max speed", "Management", "Firmware"] },
  { match: /furniture|chair|desk|table|cabinet/i, fields: ["Material", "Colour", "Dimensions", "Weight capacity", "Adjustable"] },
  { match: /vehicle|car|van|truck|motorbike/i, fields: ["Plate number", "Model year", "Engine", "Fuel type", "Transmission", "Seats", "Colour", "Odometer"] },
];

/** Suggested fields for a category name, or [] if nothing matches. */
export function suggestSpecFields(categoryName = "") {
  const preset = SPEC_PRESETS.find((p) => p.match.test(categoryName));
  return preset ? [...preset.fields] : [];
}

const key = (label) => (label || "").trim().toLowerCase();

/**
 * Form rows for an asset: the category's fields first (fixed label),
 * then any extra details already saved on the asset (editable label).
 * Values typed so far are kept when the category changes.
 */
export function mergeSpecs(templateFields = [], existing = []) {
  const byLabel = new Map(existing.filter((s) => key(s.label)).map((s) => [key(s.label), s]));
  const rows = templateFields.map((field) => ({
    label: field,
    value: byLabel.get(key(field))?.value ?? "",
    fixed: true,
  }));
  const used = new Set(templateFields.map(key));
  for (const spec of existing) {
    if (!used.has(key(spec.label)) && (key(spec.label) || (spec.value || "").trim())) {
      rows.push({ label: spec.label || "", value: spec.value || "", fixed: false });
      used.add(key(spec.label));
    }
  }
  return rows;
}

/** The exact problem with the spec rows, or "" when they are fine. */
export function getSpecsError(rows = []) {
  const seen = new Set();
  for (const row of rows) {
    const label = (row.label || "").trim();
    const value = (row.value || "").trim();
    if (!value) continue;
    if (!label) return `The detail with value "${value}" needs a name (e.g. RAM).`;
    if (label.length > 60) return `Detail name "${label.slice(0, 20)}..." must not exceed 60 characters.`;
    if (value.length > 255) return `The value for "${label}" must not exceed 255 characters.`;
    if (seen.has(key(label))) return `Detail "${label}" is listed twice.`;
    seen.add(key(label));
  }
  const filled = rows.filter((r) => (r.value || "").trim()).length;
  if (filled > 30) return "An asset can have at most 30 details.";
  return "";
}

/** What is sent to the API: only rows with a value. */
export function specsToPayload(rows = []) {
  return rows
    .map((r) => ({ label: (r.label || "").trim(), value: (r.value || "").trim() }))
    .filter((r) => r.value);
}

/** Clean list of category field names (trimmed, no blanks). */
export function cleanFieldNames(names = []) {
  return names.map((n) => (n || "").trim()).filter(Boolean);
}

/** The exact problem with a category's field names, or "". */
export function getFieldNamesError(names = []) {
  const seen = new Set();
  const clean = cleanFieldNames(names);
  if (clean.length > 30) return "A category can have at most 30 spec fields.";
  for (const name of clean) {
    if (name.length > 60) return `Spec field "${name.slice(0, 20)}..." must not exceed 60 characters.`;
    if (seen.has(key(name))) return `Spec field "${name}" is listed twice.`;
    seen.add(key(name));
  }
  return "";
}
