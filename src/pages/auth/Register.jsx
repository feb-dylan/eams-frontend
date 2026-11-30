import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import authApi from "../../services/authApi";
import PasswordChecklist from "../../components/common/PasswordChecklist";
import { getErrorMessage, getFieldErrors } from "../../utils/apiError";
import { getEmailError, getPasswordError } from "../../utils/validation";

const Register = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const setFieldError = (field, message) =>
    setFieldErrors((prev) => ({ ...prev, [field]: message }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // =====================================================
    // FRONTEND VALIDATION (same rules and messages as the API)
    // =====================================================

    const errors = {
      email: getEmailError(email),
      password: getPasswordError(password),
      confirmPassword: !confirmPassword
        ? "Please confirm your password."
        : password !== confirmPassword
          ? "Passwords do not match."
          : "",
    };
    setFieldErrors(errors);

    if (errors.email || errors.password || errors.confirmPassword) {
      setError("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);

    try {
      const message = await authApi.register(email.trim(), password);

      setSuccess(
        typeof message === "string"
          ? message
          : "Registration successful. Please check your email to verify your account."
      );

      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setFieldErrors({});
    } catch (err) {
      // Backend sends { message, messages: { email, password } }
      setFieldErrors(getFieldErrors(err));

      if (err.response?.status === 409) {
        setFieldError("email", "An account with this email already exists.");
        setError("An account with this email already exists.");
      } else {
        setError(getErrorMessage(err, "Registration failed. Please try again."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center"
      style={{
        background: "#f5f7fb",
      }}
    >
      <div className="container py-5">
        <div className="row justify-content-center">

          <div className="col-12 col-sm-10 col-md-7 col-lg-5">

            {/* =================================================
                REGISTER CARD
            ================================================== */}

            <div className="card border-0 shadow-sm rounded-4">

              <div className="card-body p-4 p-md-5">

                {/* =================================================
                    BRAND
                ================================================== */}

                <div className="text-center mb-4">

                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-3 mb-3"
                    style={{
                      width: "55px",
                      height: "55px",
                      background: "#0d6efd",
                      color: "white",
                    }}
                  >
                    <i className="bi bi-box-seam-fill fs-4"></i>
                  </div>

                  <h2 className="fw-bold mb-1">
                    Create Account
                  </h2>

                  <p className="text-muted mb-0">
                    Join EAMS to manage your assets
                  </p>

                </div>

                {/* =================================================
                    ERROR
                ================================================== */}

                {error && (
                  <div
                    className="alert alert-danger d-flex align-items-start"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-circle me-2 mt-1"></i>

                    <div>
                      {error}
                    </div>
                  </div>
                )}

                {/* =================================================
                    SUCCESS
                ================================================== */}

                {success && (
                  <div
                    className="alert alert-success"
                    role="alert"
                  >
                    <div className="d-flex align-items-start">

                      <i className="bi bi-check-circle me-2 mt-1"></i>

                      <div>
                        <div>{success}</div>

                        <div className="mt-3">
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => navigate("/login")}
                          >
                            Go to Login
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {/* =================================================
                    REGISTER FORM
                ================================================== */}

                {!success && (
                  <form onSubmit={handleSubmit} noValidate>

                    {/* =============================================
                        EMAIL
                    ============================================== */}

                    <div className="mb-3">

                      <label
                        htmlFor="email"
                        className="form-label fw-semibold"
                      >
                        Email
                      </label>

                      <div className="input-group has-validation">

                        <span className="input-group-text">
                          <i className="bi bi-envelope"></i>
                        </span>

                        <input
                          id="email"
                          type="email"
                          className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) setFieldError("email", getEmailError(e.target.value));
                          }}
                          onBlur={() => email && setFieldError("email", getEmailError(email))}
                          disabled={loading}
                          autoComplete="email"
                          aria-invalid={!!fieldErrors.email}
                          aria-describedby="email-error"
                          required
                        />

                        {fieldErrors.email && (
                          <div id="email-error" className="invalid-feedback">
                            {fieldErrors.email}
                          </div>
                        )}

                      </div>

                    </div>

                    {/* =============================================
                        PASSWORD
                    ============================================== */}

                    <div className="mb-3">

                      <label
                        htmlFor="password"
                        className="form-label fw-semibold"
                      >
                        Password
                      </label>

                      <div className="input-group has-validation">

                        <span className="input-group-text">
                          <i className="bi bi-lock"></i>
                        </span>

                        <input
                          id="password"
                          type="password"
                          className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
                          placeholder="Create a strong password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldErrors.password) setFieldError("password", getPasswordError(e.target.value));
                          }}
                          disabled={loading}
                          autoComplete="new-password"
                          aria-invalid={!!fieldErrors.password}
                          aria-describedby="password-rules password-error"
                          required
                        />

                        {fieldErrors.password && (
                          <div id="password-error" className="invalid-feedback">
                            {fieldErrors.password}
                          </div>
                        )}

                      </div>

                      <PasswordChecklist id="password-rules" password={password} />

                    </div>

                    {/* =============================================
                        CONFIRM PASSWORD
                    ============================================== */}

                    <div className="mb-4">

                      <label
                        htmlFor="confirmPassword"
                        className="form-label fw-semibold"
                      >
                        Confirm Password
                      </label>

                      <div className="input-group has-validation">

                        <span className="input-group-text">
                          <i className="bi bi-lock-fill"></i>
                        </span>

                        <input
                          id="confirmPassword"
                          type="password"
                          className={`form-control ${fieldErrors.confirmPassword ? "is-invalid" : ""}`}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (fieldErrors.confirmPassword) {
                              setFieldError("confirmPassword",
                                e.target.value === password ? "" : "Passwords do not match.");
                            }
                          }}
                          disabled={loading}
                          autoComplete="new-password"
                          aria-invalid={!!fieldErrors.confirmPassword}
                          aria-describedby="confirm-error"
                          required
                        />

                        {fieldErrors.confirmPassword && (
                          <div id="confirm-error" className="invalid-feedback">
                            {fieldErrors.confirmPassword}
                          </div>
                        )}

                      </div>

                      {confirmPassword && !fieldErrors.confirmPassword && (
                        <div className={`small mt-1 ${confirmPassword === password ? "text-success" : "text-danger"}`}>
                          <i className={`bi ${confirmPassword === password ? "bi-check-circle-fill" : "bi-x-circle"} me-1`}></i>
                          {confirmPassword === password ? "Passwords match" : "Passwords do not match yet"}
                        </div>
                      )}

                    </div>

                    {/* =============================================
                        REGISTER BUTTON
                    ============================================== */}

                    <button
                      type="submit"
                      className="btn btn-primary w-100 py-2"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          ></span>

                          Creating Account...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-person-plus me-2"></i>
                          Create Account
                        </>
                      )}
                    </button>

                  </form>
                )}

                {/* =================================================
                    LOGIN LINK
                ================================================== */}

                <div className="text-center mt-4">

                  <span className="text-muted">
                    Already have an account?
                  </span>{" "}

                  <Link
                    to="/login"
                    className="text-decoration-none fw-semibold"
                  >
                    Login
                  </Link>

                </div>

              </div>
            </div>

            {/* =================================================
                BACK TO HOME
            ================================================== */}

            <div className="text-center mt-3">

              <Link
                to="/"
                className="text-muted text-decoration-none small"
              >
                <i className="bi bi-arrow-left me-1"></i>
                Back to Home
              </Link>

            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Register;