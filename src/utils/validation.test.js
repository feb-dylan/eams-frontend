import { describe, expect, it } from "vitest";
import { checkPassword, getEmailError, getPasswordError } from "./validation";

// Same cases as the backend tests (PasswordPolicyTest / EmailPolicyTest),
// so both sides are guaranteed to show the same message.

describe("getPasswordError", () => {
  it.each(["Password123!", "Welcome2026!", "NewPassword456!", "aB3$efgh"])("accepts %s", (pw) => {
    expect(getPasswordError(pw)).toBe("");
  });

  it("says when the uppercase letter is missing", () => {
    expect(getPasswordError("password123!")).toBe("Password must contain an uppercase letter (A-Z).");
  });

  it("says when the lowercase letter is missing", () => {
    expect(getPasswordError("PASSWORD123!")).toBe("Password must contain a lowercase letter (a-z).");
  });

  it("says when the number is missing", () => {
    expect(getPasswordError("Password!!!")).toBe("Password must contain a number (0-9).");
  });

  it("says when the special character is missing", () => {
    expect(getPasswordError("Password123")).toBe("Password must contain a special character (e.g. ! @ # $ %).");
  });

  it("says how long a short password is", () => {
    expect(getPasswordError("Ab1!")).toBe("Password must contain at least 8 characters (currently 4).");
  });

  it("lists every missing rule together", () => {
    expect(getPasswordError("abc")).toBe(
      "Password must contain at least 8 characters (currently 3), an uppercase letter (A-Z), " +
        "a number (0-9) and a special character (e.g. ! @ # $ %)."
    );
  });

  it("rejects passwords over 100 characters", () => {
    expect(getPasswordError("Aa1!" + "x".repeat(97))).toBe(
      "Password must be 100 characters or fewer (currently 101)."
    );
  });

  it("does not count a space as a special character", () => {
    expect(getPasswordError("Password 123")).toBe("Password must contain a special character (e.g. ! @ # $ %).");
  });

  it("asks for a password when empty", () => {
    expect(getPasswordError("")).toBe("Password is required.");
  });
});

describe("checkPassword (live checklist)", () => {
  const status = (pw) => Object.fromEntries(checkPassword(pw).map((r) => [r.id, r.ok]));

  it("turns each rule green independently", () => {
    expect(status("abc")).toEqual({ length: false, upper: false, lower: true, number: false, special: false });
    expect(status("Abcdefgh")).toEqual({ length: true, upper: true, lower: true, number: false, special: false });
    expect(status("Abcdefg1!")).toEqual({ length: true, upper: true, lower: true, number: true, special: true });
  });

  it("starts with every rule unmet", () => {
    expect(checkPassword("").every((r) => !r.ok)).toBe(true);
  });
});

describe("getEmailError", () => {
  it.each([
    "alice@eams.demo",
    "first.last@company.com",
    "name+tag@mail.example.org",
    "o'brien@sub-domain.co.uk",
    "  padded@company.com  ",
  ])("accepts %s", (email) => {
    expect(getEmailError(email)).toBe("");
  });

  it.each([
    ["", "Email is required."],
    ["alicecompany.com", 'Email is missing the "@" symbol (example: name@company.com).'],
    ["alice@@company.com", 'Email can only contain one "@" symbol.'],
    ["a@b@company.com", 'Email can only contain one "@" symbol.'],
    ["@company.com", 'Email is missing the name before "@" (example: name@company.com).'],
    ["alice@", 'Email is missing the domain after "@" (example: name@company.com).'],
    ["alice@company", 'Email domain "company" is missing a dot and ending (example: company.com).'],
    ["alice smith@company.com", "Email cannot contain spaces."],
    ["alice#1@company.com", "The part before \"@\" can only use letters, numbers and . _ % + - '"],
    [".alice@company.com", 'The part before "@" cannot start or end with a dot, or have two dots in a row.'],
    ["al..ice@company.com", 'The part before "@" cannot start or end with a dot, or have two dots in a row.'],
    ["alice@company..com", 'Email domain "company..com" cannot start or end with a dot, or have two dots in a row.'],
    ["alice@.company.com", 'Email domain ".company.com" cannot start or end with a dot, or have two dots in a row.'],
    ["alice@comp_any.com", 'Email domain "comp_any.com" can only use letters, numbers and hyphens.'],
    ["alice@company.c", "Email domain must end with at least 2 letters, like .com or .org."],
    ["alice@company.123", "Email domain must end with at least 2 letters, like .com or .org."],
  ])("%s -> specific message", (email, expected) => {
    expect(getEmailError(email)).toBe(expected);
  });
});
