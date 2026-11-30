/**
 * Password and email rules shown to the user.
 *
 * These mirror eams-backend/src/main/java/com/eams/validation/PasswordPolicy.java
 * and EmailPolicy.java, so the browser and the API give identical messages.
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 100;
export const EMAIL_MAX = 254;

const isLetterOrDigit = (ch) => /[\p{L}\p{N}]/u.test(ch);
const isWhitespace = (ch) => /\s/.test(ch);

/**
 * Each rule has a short `label` for the live checklist and a `missing`
 * phrase used in the error sentence.
 */
export const PASSWORD_RULES = [
  {
    id: "length",
    label: `At least ${PASSWORD_MIN} characters`,
    test: (pw) => pw.length >= PASSWORD_MIN,
    missing: (pw) => `at least ${PASSWORD_MIN} characters (currently ${pw.length})`,
  },
  {
    id: "upper",
    label: "One uppercase letter (A-Z)",
    test: (pw) => /\p{Lu}/u.test(pw),
    missing: () => "an uppercase letter (A-Z)",
  },
  {
    id: "lower",
    label: "One lowercase letter (a-z)",
    test: (pw) => /\p{Ll}/u.test(pw),
    missing: () => "a lowercase letter (a-z)",
  },
  {
    id: "number",
    label: "One number (0-9)",
    test: (pw) => /\p{Nd}/u.test(pw),
    missing: () => "a number (0-9)",
  },
  {
    id: "special",
    label: "One special character (! @ # $ %)",
    test: (pw) => [...pw].some((ch) => !isLetterOrDigit(ch) && !isWhitespace(ch)),
    missing: () => "a special character (e.g. ! @ # $ %)",
  },
];

/** [{ id, label, ok }] for the live checklist. */
export function checkPassword(password = "") {
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, ok: rule.test(password) }));
}

function joinWithAnd(parts) {
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** The exact problem with a new password, or "" when it is valid. */
export function getPasswordError(password = "") {
  if (!password) return "Password is required.";
  if (password.length > PASSWORD_MAX) {
    return `Password must be ${PASSWORD_MAX} characters or fewer (currently ${password.length}).`;
  }
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.missing(password));
  return missing.length ? `Password must contain ${joinWithAnd(missing)}.` : "";
}

const LOCAL_ALLOWED = /^[A-Za-z0-9._%+\-']+$/;
const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const TOP_LEVEL = /^[A-Za-z]{2,}$/;

/** The exact problem with an email address, or "" when it is valid. */
export function getEmailError(rawEmail = "") {
  const email = (rawEmail ?? "").trim();

  if (!email) return "Email is required.";
  if (email.length > EMAIL_MAX) return `Email must be ${EMAIL_MAX} characters or fewer.`;
  if (/\s/.test(email)) return "Email cannot contain spaces.";

  const at = email.indexOf("@");
  if (at < 0) return 'Email is missing the "@" symbol (example: name@company.com).';
  if (email.indexOf("@", at + 1) >= 0) return 'Email can only contain one "@" symbol.';

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);

  if (!local) return 'Email is missing the name before "@" (example: name@company.com).';
  if (!domain) return 'Email is missing the domain after "@" (example: name@company.com).';

  if (!LOCAL_ALLOWED.test(local)) {
    return "The part before \"@\" can only use letters, numbers and . _ % + - '";
  }
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return 'The part before "@" cannot start or end with a dot, or have two dots in a row.';
  }

  if (!domain.includes(".")) {
    return `Email domain "${domain}" is missing a dot and ending (example: company.com).`;
  }
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return `Email domain "${domain}" cannot start or end with a dot, or have two dots in a row.`;
  }

  const labels = domain.split(".");
  if (!labels.every((label) => DOMAIN_LABEL.test(label))) {
    return `Email domain "${domain}" can only use letters, numbers and hyphens.`;
  }
  if (!TOP_LEVEL.test(labels[labels.length - 1])) {
    return "Email domain must end with at least 2 letters, like .com or .org.";
  }
  return "";
}
