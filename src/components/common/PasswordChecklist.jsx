import { checkPassword } from "../../utils/validation";

/**
 * Live list of password rules: each one turns green as soon as it is met,
 * so the user can see exactly what is still missing while typing.
 */
const PasswordChecklist = ({ password = "", id }) => {
  const rules = checkPassword(password);
  const started = password.length > 0;

  return (
    <ul id={id} className="list-unstyled small mt-2 mb-0" aria-live="polite">
      {rules.map((rule) => {
        const color = rule.ok ? "text-success" : started ? "text-danger" : "text-muted";
        const icon = rule.ok ? "bi-check-circle-fill" : started ? "bi-x-circle" : "bi-circle";
        return (
          <li key={rule.id} className={`d-flex align-items-center ${color}`} data-rule={rule.id}>
            <i className={`bi ${icon} me-2`} aria-hidden="true"></i>
            <span>{rule.label}</span>
            <span className="visually-hidden">{rule.ok ? " (done)" : " (missing)"}</span>
          </li>
        );
      })}
    </ul>
  );
};

export default PasswordChecklist;
