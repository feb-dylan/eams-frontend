import { describe, expect, it } from "vitest";
import {
  cleanFieldNames,
  getFieldNamesError,
  getSpecsError,
  mergeSpecs,
  specsToPayload,
  suggestSpecFields,
} from "./specs";

describe("suggestSpecFields", () => {
  it("suggests computer fields for laptops", () => {
    expect(suggestSpecFields("Laptop")).toContain("RAM");
    expect(suggestSpecFields("Desktop Computer")).toContain("Processor (CPU)");
  });

  it("suggests vehicle fields", () => {
    expect(suggestSpecFields("Vehicle")).toContain("Plate number");
  });

  it("returns nothing for unknown categories", () => {
    expect(suggestSpecFields("Kitchen")).toEqual([]);
  });
});

describe("mergeSpecs", () => {
  it("shows the category fields first, filled with saved values", () => {
    const rows = mergeSpecs(["CPU", "RAM"], [{ label: "ram", value: "16 GB" }]);
    expect(rows).toEqual([
      { label: "CPU", value: "", fixed: true },
      { label: "RAM", value: "16 GB", fixed: true },
    ]);
  });

  it("keeps saved details the category does not have as editable extra rows", () => {
    const rows = mergeSpecs(["CPU"], [{ label: "Colour", value: "Silver" }]);
    expect(rows[1]).toEqual({ label: "Colour", value: "Silver", fixed: false });
  });

  it("works with no category fields", () => {
    expect(mergeSpecs([], [{ label: "RAM", value: "8 GB" }])).toEqual([
      { label: "RAM", value: "8 GB", fixed: false },
    ]);
  });
});

describe("getSpecsError", () => {
  it("accepts filled and empty rows", () => {
    expect(getSpecsError([{ label: "RAM", value: "8 GB" }, { label: "GPU", value: "" }])).toBe("");
  });

  it("says when a value has no name", () => {
    expect(getSpecsError([{ label: " ", value: "16 GB" }])).toBe(
      'The detail with value "16 GB" needs a name (e.g. RAM).'
    );
  });

  it("says when a detail is listed twice", () => {
    expect(getSpecsError([{ label: "RAM", value: "8 GB" }, { label: "ram", value: "16 GB" }])).toBe(
      'Detail "ram" is listed twice.'
    );
  });

  it("says when a value is too long", () => {
    expect(getSpecsError([{ label: "Notes", value: "x".repeat(256) }])).toBe(
      'The value for "Notes" must not exceed 255 characters.'
    );
  });
});

describe("specsToPayload", () => {
  it("trims and drops empty values", () => {
    expect(
      specsToPayload([
        { label: " CPU ", value: " i5 ", fixed: true },
        { label: "GPU", value: "", fixed: true },
      ])
    ).toEqual([{ label: "CPU", value: "i5" }]);
  });
});

describe("category field names", () => {
  it("cleans blanks", () => {
    expect(cleanFieldNames([" CPU ", "", "RAM"])).toEqual(["CPU", "RAM"]);
  });

  it("rejects duplicates by name", () => {
    expect(getFieldNamesError(["RAM", "ram"])).toBe('Spec field "ram" is listed twice.');
  });
});
