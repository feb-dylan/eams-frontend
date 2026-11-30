import { useState } from "react";
import authApi from "../../services/authApi";
import AuthCard from "./AuthCard";
import { getErrorMessage, getFieldErrors } from "../../utils/apiError";
import { getEmailError } from "../../utils/validation";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const problem = getEmailError(email);
    setEmailError(problem);
    if (problem) return;

    setLoading(true);
    try {
      const result = await authApi.forgotPassword(email.trim());
      setMessage(result.message);
    } catch (err) {
      setEmailError(getFieldErrors(err).email || "");
      setError(getErrorMessage(err, "Could not send the reset link."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard icon="bi-key" title="Forgot password" subtitle="We'll email you a link to choose a new one">
      {message ? (
        <div className="alert alert-success" role="status">{message}</div>
      ) : (
        <form onSubmit={submit} noValidate>
          {error && !emailError && <div className="alert alert-danger" role="alert">{error}</div>}
          <div className="mb-3">
            <label htmlFor="forgot-email" className="form-label fw-semibold">Email</label>
            <input id="forgot-email" type="email"
                   className={`form-control ${emailError ? "is-invalid" : ""}`}
                   value={email} placeholder="name@company.com"
                   onChange={(e) => {
                     setEmail(e.target.value);
                     if (emailError) setEmailError(getEmailError(e.target.value));
                   }}
                   autoComplete="email" required disabled={loading}
                   aria-invalid={!!emailError} aria-describedby="forgot-email-error" />
            {emailError && <div id="forgot-email-error" className="invalid-feedback">{emailError}</div>}
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading || !email.trim()}>
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthCard>
  );
};

export default ForgotPassword;
