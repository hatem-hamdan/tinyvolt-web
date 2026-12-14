import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../../api/client";
import { loginAccount, loginWithGoogle, registerAccount, requestPasswordReset } from "../../api/authApi";
import { useStore } from "../../context/StoreContext";
import { Spinner } from "../Spinner";
import { isArabic, t } from "../../i18n";

const GOOGLE_SRC = "https://accounts.google.com/gsi/client";
const googleCallback = { current: null };
let googleScript = null;
let googleClientReady = "";

function loadGoogleScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (googleScript) {
    return googleScript;
  }

  googleScript = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GOOGLE_SRC}"]`);

    function done() {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }

      reject(new Error("google"));
    }

    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }

      existing.addEventListener("load", done, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GOOGLE_SRC;
    script.async = true;
    script.defer = true;
    script.onload = done;
    script.onerror = reject;
    document.head.appendChild(script);
  }).catch((error) => {
    googleScript = null;
    throw error;
  });

  return googleScript;
}

function renderGoogleButton(clientId) {
  return loadGoogleScript().then(
    () =>
      new Promise((resolve) => {
        const paint = () => {
          const slot = document.getElementById("google-button");

          if (!slot || !window.google?.accounts?.id) {
            resolve(false);
            return;
          }

          if (googleClientReady !== clientId) {
            window.google.accounts.id.initialize({
              client_id: clientId,
              callback: (response) => googleCallback.current?.(response),
              auto_select: false,
              cancel_on_tap_outside: false,
              ux_mode: "popup",
              context: "signin",
              itp_support: true,
            });
            googleClientReady = clientId;
          }

          slot.innerHTML = "";
          const width = Math.max(240, Math.min(Math.floor(slot.getBoundingClientRect().width || slot.clientWidth || 320), 400));
          window.google.accounts.id.renderButton(slot, {
            theme: "outline",
            size: "large",
            type: "standard",
            text: "continue_with",
            shape: "pill",
            width,
            locale: isArabic ? "ar" : "en",
          });
          resolve(true);
        };

        requestAnimationFrame(() => requestAnimationFrame(paint));
      })
  );
}

export function AuthDialog() {
  const { authOpen, setAuthOpen, googleClientId, saveSession } = useStore();
  const [mode, setMode] = useState("signin");
  const [step, setStep] = useState("main");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (googleClientId) {
      loadGoogleScript().catch(() => {});
    }
  }, [googleClientId]);

  useEffect(() => {
    googleCallback.current = async (response) => {
      if (!response?.credential) {
        return;
      }

      setBusy(true);
      setError("");

      try {
        const result = await loginWithGoogle(response.credential);
        saveSession(result.data);
      } catch (requestError) {
        if (mounted.current) {
          setError(t(errorMessage(requestError, "Google sign-in failed. Please try again.")));
        }
      } finally {
        if (mounted.current) {
          setBusy(false);
        }
      }
    };

    return () => {
      googleCallback.current = null;
    };
  }, [saveSession]);

  useEffect(() => {
    if (!authOpen || step !== "main" || !googleClientId) {
      return undefined;
    }

    let cancelled = false;
    setGoogleReady(false);

    function paint(attempt = 0) {
      renderGoogleButton(googleClientId)
        .then((ok) => {
          if (cancelled) {
            return;
          }

          if (!ok && attempt < 8) {
            window.setTimeout(() => paint(attempt + 1), 120);
            return;
          }

          setGoogleReady(true);

          if (!ok) {
            setError(t("Could not load Google sign-in. Check your connection."));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setGoogleReady(true);
            setError(t("Could not load Google sign-in. Check your connection."));
          }
        });
    }

    paint();

    return () => {
      cancelled = true;
    };
  }, [authOpen, step, googleClientId]);

  if (!authOpen) {
    return null;
  }

  function close() {
    setAuthOpen(false);
    setError("");
    setNotice("");
    setStep("main");
  }

  async function sendReset(event) {
    event.preventDefault();

    if (sending) {
      return;
    }

    const email = String(new FormData(event.currentTarget).get("email") || "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("Enter a valid email address."));
      return;
    }

    setSending(true);
    setError("");

    try {
      const result = await requestPasswordReset(email);
      setNotice(t(result.data?.message || "If an account exists for that email, we sent a reset link."));
    } catch (requestError) {
      setError(errorMessage(requestError, t("Could not send the reset email. Try again.")));
    } finally {
      setSending(false);
    }
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("Enter a valid email address."));
      return;
    }

    setBusy(true);
    setError("");

    try {
      if (mode === "register") {
        const fullName = String(form.get("fullName") || "").trim();
        const confirm = String(form.get("confirm") || "");

        if (fullName.length < 2) {
          setError(t("Enter your full name."));
          return;
        }

        if (password.length < 8) {
          setError(t("Use at least 8 characters."));
          return;
        }

        if (password !== confirm) {
          setError(t("Passwords do not match."));
          return;
        }

        const result = await registerAccount({ fullName, email, password });
        saveSession(result.data);
      } else {
        const result = await loginAccount({ email, password });
        saveSession(result.data);
      }
    } catch (requestError) {
      const fallback = t(mode === "register" ? "Could not create your account." : "Email or password is incorrect.");
      setError(
        requestError.response?.status === 409
          ? t("An account with this email already exists. Sign in instead.")
          : t(errorMessage(requestError, fallback))
      );
    } finally {
      setBusy(false);
    }
  }

  const register = mode === "register";

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true">
        <button type="button" className="close-button" onClick={close} aria-label="Close">
          ×
        </button>
        {step === "forgot" ? (
          <form onSubmit={sendReset}>
            <div className="eyebrow">NexuvoSaudi</div>
            <h2>{t("Reset your password")}</h2>
            <p className="muted">{t("Enter the email on your account. If we find it, we will send a link that expires in 30 minutes.")}</p>
            {notice ? (
              <p className="muted">{notice}</p>
            ) : (
              <div className="field">
                <label htmlFor="resetEmail">{t("Email")}</label>
                <input id="resetEmail" name="email" type="email" autoComplete="email" placeholder="you@email.com" />
              </div>
            )}
            <p className="form-error">{error}</p>
            {notice ? null : (
              <button type="submit" className="primary full" disabled={sending}>
                {sending ? <Spinner label={t("Sending…")} /> : t("Send reset link")}
              </button>
            )}
            <div className="switch-line">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setStep("main");
                  setError("");
                  setNotice("");
                }}
              >
                {t("Back to sign in")}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={submit}>
            <div className="eyebrow">NexuvoSaudi</div>
            <h2>{t(register ? "Create your account" : "Welcome back")}</h2>
            <p className="muted">{t(register ? "Save your details and check out faster." : "Sign in to your NexuvoSaudi account.")}</p>
            {googleClientId ? (
              <div className="google-slot">
                {googleReady ? null : <Spinner label={t("Loading Google…")} />}
                <div id="google-button" />
              </div>
            ) : (
              <p className="small">{t("Google sign-in is not available yet. Please use email for now.")}</p>
            )}
            {busy ? <Spinner label={t("Please wait…")} /> : null}
            <div className="divider">{t("OR")}</div>
            {register ? (
              <div className="field">
                <label htmlFor="fullName">{t("Full name")}</label>
                <input id="fullName" name="fullName" autoComplete="name" placeholder="Alex Morgan" />
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="email">{t("Email")}</label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder="you@email.com" />
            </div>
            <div className="field">
              <label htmlFor="password">{t("Password")}</label>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={t(register ? "At least 8 characters" : "Your password")}
              />
            </div>
            {register ? (
              <div className="field">
                <label htmlFor="confirm">{t("Confirm password")}</label>
                <input id="confirm" name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={t("Repeat password")} />
              </div>
            ) : (
              <button
                type="button"
                className="text-button forgot-link"
                onClick={() => {
                  setError("");
                  setNotice("");
                  setStep("forgot");
                }}
              >
                {t("Forgot password?")}
              </button>
            )}
            <p className="form-error">{error}</p>
            <button type="submit" className="primary full" disabled={busy}>
              {busy ? (
                <Spinner label={t(register ? "Creating account…" : "Signing in…")} />
              ) : (
                t(register ? "Create account" : "Sign in")
              )}
            </button>
            <button type="button" className="text-button" style={{ display: "block", margin: "8px auto 0" }} onClick={() => setShowPassword((value) => !value)}>
              {t(showPassword ? "Hide password" : "Show password")}
            </button>
            <div className="switch-line">
              {t(register ? "Already have an account? " : "New here? ")}
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode(register ? "signin" : "register");
                  setError("");
                }}
              >
                {t(register ? "Sign in" : "Create account")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
