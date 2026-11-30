import { useEffect, useState } from "react";
import { getErrorMessage } from "../../utils/apiError";
import { cleanFieldNames, getFieldNamesError, suggestSpecFields } from "../../utils/specs";

const CategoryForm = ({
  initialData,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [lifespan, setLifespan] = useState("");
  const [specFields, setSpecFields] = useState([]);
  const [newField, setNewField] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
      setDescription(initialData.description || "");
      setLifespan(initialData.expectedLifespanMonths ?? "");
      setSpecFields(initialData.specFields || []);
    } else {
      setName("");
      setDescription("");
      setLifespan("");
      setSpecFields([]);
    }
    setNewField("");
    setError("");
  }, [initialData]);

  const suggestions = suggestSpecFields(name);
  const missingSuggestions = suggestions.filter(
    (s) => !specFields.some((f) => f.trim().toLowerCase() === s.toLowerCase())
  );

  const addField = () => {
    const value = newField.trim();
    if (!value) return;
    if (specFields.some((f) => f.trim().toLowerCase() === value.toLowerCase())) {
      setError(`Spec field "${value}" is already in the list.`);
      return;
    }
    setError("");
    setSpecFields((list) => [...list, value]);
    setNewField("");
  };

  const move = (index, delta) => {
    setSpecFields((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      setError("Category name is required.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Category name must not exceed 100 characters.");
      return;
    }

    if (trimmedDescription.length > 255) {
      setError("Description must not exceed 255 characters.");
      return;
    }

    const fieldsError = getFieldNamesError(specFields);
    if (fieldsError) {
      setError(fieldsError);
      return;
    }

    try {
      await onSubmit({
        name: trimmedName,
        description: trimmedDescription || null,
        expectedLifespanMonths: lifespan === "" ? null : Number(lifespan),
        specFields: cleanFieldNames(specFields),
      });
    } catch (error) {
      console.error(error);
      setError(getErrorMessage(error, "Failed to save category."));
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="mb-3">
        <label className="form-label" htmlFor="category-name">
          Category Name
        </label>

        <input
          id="category-name"
          type="text"
          className="form-control"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          disabled={loading}
          placeholder="Enter category name"
        />
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="category-description">
          Description
        </label>

        <textarea
          id="category-description"
          className="form-control"
          rows="3"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={255}
          disabled={loading}
          placeholder="Enter category description"
        />
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="category-lifespan">
          Expected lifespan (months)
        </label>
        <input
          id="category-lifespan"
          type="number"
          min="1"
          max="600"
          className="form-control"
          value={lifespan}
          onChange={(e) => setLifespan(e.target.value)}
          disabled={loading}
          placeholder="e.g. 48 for laptops"
        />
        <div className="form-text">
          Used for the asset health score and depreciation. Empty = 48 months.
        </div>
      </div>

      {/* ---------------- spec fields ---------------- */}
      <div className="mb-3">
        <label className="form-label mb-0" htmlFor="category-new-field">
          Specification fields
        </label>
        <div className="form-text mt-0 mb-2">
          The technical details every asset in this category should have
          (e.g. a laptop: CPU, RAM, Storage). They appear on the asset form.
        </div>

        {specFields.length > 0 && (
          <ul className="list-group mb-2">
            {specFields.map((field, i) => (
              <li key={i}className="list-group-item d-flex align-items-center gap-2 py-1">
                <span className="text-muted small" style={{ width: 20 }}>{i + 1}.</span>
                <input
                  className="form-control form-control-sm"
                  value={field}
                  maxLength={60}
                  aria-label={`Spec field ${i + 1}`}
                  disabled={loading}
                  onChange={(e) =>
                    setSpecFields((list) => list.map((f, j) => (j === i ? e.target.value : f)))
                  }
                />
                <button type="button" className="btn btn-sm btn-light" disabled={loading || i === 0}
                        onClick={() => move(i, -1)} aria-label={`Move ${field} up`}>
                  <i className="bi bi-arrow-up"></i>
                </button>
                <button type="button" className="btn btn-sm btn-light"
                        disabled={loading || i === specFields.length - 1}
                        onClick={() => move(i, 1)} aria-label={`Move ${field} down`}>
                  <i className="bi bi-arrow-down"></i>
                </button>
                <button type="button" className="btn btn-sm btn-outline-danger" disabled={loading}
                        onClick={() => setSpecFields((list) => list.filter((_, j) => j !== i))}
                        aria-label={`Remove ${field}`}>
                  <i className="bi bi-x-lg"></i>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="input-group">
          <input
            id="category-new-field"
            className="form-control"
            value={newField}
            maxLength={60}
            placeholder="e.g. RAM"
            disabled={loading}
            onChange={(e) => setNewField(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addField();
              }
            }}
          />
          <button type="button" className="btn btn-outline-primary" onClick={addField}
                  disabled={loading || !newField.trim()}>
            <i className="bi bi-plus-lg me-1"></i> Add field
          </button>
        </div>

        {missingSuggestions.length > 0 && (
          <div className="mt-2">
            <button type="button" className="btn btn-sm btn-link px-0" disabled={loading}
                    onClick={() => setSpecFields((list) => [...list, ...missingSuggestions])}>
              <i className="bi bi-magic me-1"></i>
              Add suggested fields: {missingSuggestions.join(", ")}
            </button>
          </div>
        )}
      </div>

      <div className="d-flex gap-2">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
        >
          {loading
            ? "Saving..."
            : initialData
              ? "Update Category"
              : "Create Category"}
        </button>

        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default CategoryForm;
