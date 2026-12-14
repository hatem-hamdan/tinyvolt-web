import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { errorMessage } from "../api/client";
import { resetPassword } from "../api/authApi";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";
import { t } from "../i18n";

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const { saveSession } = useStore();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirm") || "");

    if (password.length < 8) {
      setError(t("Use at least 8 characters."));
      return;
    }

    if (password !== confirm) {
      setError(t("Passwords do not match."));
      return;
    }

    setBusy(true);
    setError("");

    try {
      const result = await resetPassword({ token, password });
      saveSession(result.data);
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(t(errorMessage(requestError, "This reset link is invalid or has expired.")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="reset-card">
      <div className="eyebrow">NexuvoSaudi</div>
      <h1 className="page-heading">{t("Choose a new password")}</h1>
      {token ? (
        <form onSubmit={submit}>
          <p className="muted">{t("This link works once. After you save the new password, you are signed in.")}</p>
          <div className="field">
            <label htmlFor="newPassword">{t("New password")}</label>
            <input
              id="newPassword"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("At least 8 characters")}
            />
          </div>
          <div className="field">
            <label htmlFor="confirmPassword">{t("Confirm password")}</label>
            <input
              id="confirmPassword"
              name="confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("Repeat password")}
            />
          </div>
          <p className="form-error">{error}</p>
          <button type="submit" className="primary full" disabled={busy}>
            {busy ? <Spinner label={t("Saving…")} /> : t("Save password")}
          </button>
          <button type="button" className="text-button" style={{ display: "block", margin: "8px auto 0" }} onClick={() => setShowPassword((value) => !value)}>
            {t(showPassword ? "Hide password" : "Show password")}
          </button>
        </form>
      ) : (
        <>
          <p className="muted">{t("This reset link is missing or no longer valid. Request a new one from sign in.")}</p>
          <Link className="primary" to="/">
            {t("Back to the store")}
          </Link>
        </>
      )}
    </section>
  );
}
