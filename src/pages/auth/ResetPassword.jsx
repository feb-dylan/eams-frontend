import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import authApi from "../../services/authApi";
import AuthCard from "./AuthCard";
import { getErrorMessage } from "../../utils/apiError";
import { getPasswordError } from "../../utils/validation";
import { formatDateTime, formatEnum } from "../../utils/format";
import PasswordChecklist from "../../components/common/PasswordChecklist";

/**
 * Used by both "forgot password" links and invitation links (?invite=1).
 * The email (and, for invites, the role) come from the link itself and
 * cannot be changed here - the person only chooses a password.
 */
const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const isInviteLink = params.get("invite") === "1";

  const [info, setInfo] = useState(null);           // { email, role, invite, expiresAt }
  const [linkError, setLinkError] = useState("");
  const [checking, setChecking] = useState(!!token);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    authApi.linkInfo(token)
      .then((data) => active && setInfo(data))
      .catch((err) => active && setLinkError(getErrorMessage(err, "This link is invalid or has expired.")))
      .finally(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, [token]);

  const isInvite = info ? info.invite : isInviteLink;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const problem = getPasswordError(password);
    if (problem) return setError(problem);
    if (!confirmPassword) return setError("Please confirm your password.");
    if (password !== confirmPassword) return setError("Passwords do not match.");

    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err, "This link is invalid or has expired."));
    } finally {
      setLoading(false);
    }
  };

  const loginLink = info?.email ? `/login?email=${encodeURIComponent(info.email)}` : "/login";

  let body;
  if (!token) {
    body = <div className="alert alert-danger">This link is missing its token. Please use the full link you were sent.</div>;
  } else if (checking) {
    body = (
      <div className="text-center text-muted py-4">
        <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        Checking your link...
      </div>
    );
  } else if (linkError) {
    body = (
      <>
        <div className="alert alert-danger" role="alert">{linkError}</div>
        <div className="d-flex gap-2 justify-content-center">
          <Link to="/login" className="btn btn-outline-primary">Go to login</Link>
          {!isInvite && <Link to="/forgot-password" className="btn btn-primary">Request a new link</Link>}
        </div>
      </>
    );
  } else if (done) {
    body = (
      <div className="text-center">
        <div className="alert alert-success">
          {isInvite ? "Your account is active." : "Your password is set."} You can now log in
          with <strong>{info?.email}</strong>.
        </div>
        <Link to={loginLink} className="btn btn-primary">Log in</Link>
      </div>
    );
  } else {
    body = (
      <form onSubmit={submit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <div className="mb-3">
          <label htmlFor="link-email" className="form-label fw-semibold">Email</label>
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-envelope"></i></span>
            <input id="link-email" type="email" className="form-control bg-body-secondary"
                   value={info?.email || ""} readOnly disabled aria-describedby="link-email-help" />
            <span className="input-group-text" title="Locked"><i className="bi bi-lock-fill"></i></span>
          </div>
          <div id="link-email-help" className="form-text">
            {isInvite
              ? "This is the email your administrator invited. It will be your login and cannot be changed here."
              : "You are choosing a new password for this account."}
          </div>
        </div>

        {isInvite && info?.role && (
          <div className="mb-3">
            <span className="form-label fw-semibold d-block">Role</span>
            <span className="badge text-bg-primary fs-6">
              <i className="bi bi-person-badge me-1"></i>{formatEnum(info.role)}
            </span>
            <div className="form-text">Chosen by your administrator.</div>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="new-password" className="form-label fw-semibold">
            {isInvite ? "Create a password" : "New password"}
          </label>
          <input id="new-password" type="password" className="form-control" maxLength={100}
                 value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
                 disabled={loading} required aria-describedby="reset-password-rules" autoFocus />
          <PasswordChecklist id="reset-password-rules" password={password} />
        </div>
        <div className="mb-4">
          <label htmlFor="confirm-password" className="form-label fw-semibold">Confirm password</label>
          <input id="confirm-password" type="password" className="form-control" value={confirmPassword}
                 onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password"
                 disabled={loading} required />
          {confirmPassword && (
            <div className={`small mt-1 ${confirmPassword === password ? "text-success" : "text-danger"}`}>
              <i className={`bi ${confirmPassword === password ? "bi-check-circle-fill" : "bi-x-circle"} me-1`}></i>
              {confirmPassword === password ? "Passwords match" : "Passwords do not match yet"}
            </div>
          )}
        </div>
        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
          {loading ? "Saving..." : isInvite ? "Activate my account" : "Set password"}
        </button>
        {info?.expiresAt && (
          <div className="text-center small text-muted mt-3">
            This link works once and expires {formatDateTime(info.expiresAt)}.
          </div>
        )}
      </form>
    );
  }

  return (
    <AuthCard icon={isInvite ? "bi-envelope-open" : "bi-shield-lock"}
              title={isInvite ? "Welcome to EAMS" : "Choose a new password"}
              subtitle={isInvite ? "You have been invited. Set a password to activate your account." : null}>
      {body}
    </AuthCard>
  );
};

export default ResetPassword;
