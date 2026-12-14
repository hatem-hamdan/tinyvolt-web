import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage } from "../../api/client";
import { capturePayPal, startPayPal } from "../../api/orderApi";
import { useStore } from "../../context/StoreContext";
import { contentId, readTtclid, readTtp, trackTikTok } from "../../tiktok";
import { t } from "../../i18n";
import { Spinner, WaitScreen } from "../Spinner";

export function PayPalSlot({ orderBody, validate }) {
  const slot = useRef(null);
  const navigate = useNavigate();
  const { session, paypalClientId, currency, setAuthOpen, clearCart, catalogLoading } = useStore();
  const bodyRef = useRef(orderBody);
  const validateRef = useRef(validate);
  const [phase, setPhase] = useState("loading");
  const [buttonGeneration, setButtonGeneration] = useState(0);
  bodyRef.current = orderBody;
  validateRef.current = validate;

  useEffect(() => {
    const node = slot.current;

    if (!node || !session || !paypalClientId) {
      return undefined;
    }

    let cancelled = false;
    let waitToken = 0;
    let validationBlocked = false;
    setPhase("loading");

    function stopWaiting(token) {
      if (!cancelled && (token === undefined || token === waitToken)) {
        setPhase("ready");
      }
    }

    function watchForPayPalSurface(token) {
      const frames = () => document.querySelectorAll("iframe[src*='paypal.com']").length;
      const startedWith = frames();
      const opened = () => frames() > startedWith;
      let settled = false;

      function finish() {
        if (settled) {
          return;
        }

        settled = true;
        window.removeEventListener("blur", onBlur);
        observer.disconnect();
        stopWaiting(token);
      }

      function onBlur() {
        finish();
      }

      const observer = new MutationObserver(() => {
        if (opened()) {
          finish();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      window.addEventListener("blur", onBlur);
      window.setTimeout(finish, 20000);
    }

    function showCheckoutError(text) {
      const target = document.getElementById("checkout-error");

      if (target) {
        target.textContent = text;
      }
    }

    loadPayPal(paypalClientId, currency)
      .then(() => {
        if (cancelled || !slot.current || !window.paypal) {
          return;
        }

        slot.current.innerHTML = "";
        return window.paypal
          .Buttons({
            onClick: (data, actions) => {
              return Promise.resolve(validateRef.current()).then((problem) => {
                if (problem) {
                  validationBlocked = true;
                  window.setTimeout(() => {
                    if (!cancelled) {
                      setButtonGeneration((value) => value + 1);
                    }
                  }, 0);
                  return actions.reject();
                }

                validationBlocked = false;
                return actions.resolve();
              });
            },
            createOrder: async () => {
              waitToken += 1;
              const token = waitToken;
              setPhase("paying");

              try {
                const response = await startPayPal(bodyRef.current());
                watchForPayPalSurface(token);
                return response.data.paypalOrderId;
              } catch (error) {
                showCheckoutError(errorMessage(error, t("PayPal could not start the payment.")));
                stopWaiting(token);
                throw error;
              }
            },
            onApprove: async (data) => {
              waitToken += 1;
              const token = waitToken;
              setPhase("paying");

              try {
                const response = await capturePayPal({
                  ...bodyRef.current(),
                  paypalOrderId: data.orderID,
                  ttclid: readTtclid() || undefined,
                  ttp: readTtp() || undefined,
                  pageUrl: window.location.href,
                });
                trackTikTok("Purchase", {
                  eventId: response.data.orderNumber,
                  currency: response.data.currency,
                  value: Number(response.data.total),
                  contents: (response.data.items || []).map((item) => ({
                    id: contentId(item.color, item.capacity),
                    name: `Keychain Power Bank ${item.color} ${item.capacity}`,
                    quantity: item.quantity,
                    price: Number(item.unitPrice),
                  })),
                });
                clearCart();
                navigate(`/orders/${response.data.orderNumber}`, { state: { order: response.data, justPlaced: true } });
              } catch (error) {
                showCheckoutError(errorMessage(error, t("PayPal could not complete the payment.")));
                stopWaiting(token);
              }
            },
            onCancel: () => stopWaiting(),
            onError: () => {
              if (validationBlocked) {
                validationBlocked = false;
                stopWaiting();
                return;
              }

              showCheckoutError(t("PayPal could not complete the payment."));
              stopWaiting();
            },
          })
          .render(slot.current)
          .then(() => {
            if (!cancelled) {
              setPhase((current) => (current === "paying" ? current : "ready"));
            }
          });
      })
      .catch((error) => {
        if (!cancelled && node) {
          node.textContent = errorMessage(error, t("PayPal could not load. Refresh the page and try again."));
          setPhase("ready");
        }
      });

    return () => {
      cancelled = true;

      if (node) {
        node.innerHTML = "";
      }
    };
  }, [session, paypalClientId, currency, clearCart, navigate, buttonGeneration]);

  if (!session) {
    return (
      <button type="button" className="primary full" onClick={() => setAuthOpen(true)}>
        {t("Pay now")}
      </button>
    );
  }

  if (!paypalClientId) {
    return catalogLoading ? <Spinner label={t("Loading PayPal…")} /> : <p className="small">{t("PayPal is not configured.")}</p>;
  }

  const waitingLabel = t(phase === "paying" ? "Please wait…" : "Loading PayPal…");

  return (
    <div className="paypal-box">
      {phase === "paying" ? <WaitScreen label={t("Please wait…")} /> : null}
      {phase === "loading" ? <Spinner label={waitingLabel} /> : null}
      <div ref={slot} />
    </div>
  );
}

const loaded = { currency: "", promise: null };

function loadPayPal(clientId, currency) {
  if (window.paypal && loaded.currency === currency) {
    return Promise.resolve();
  }

  if (loaded.promise && loaded.currency === currency) {
    return loaded.promise;
  }

  const previous = document.getElementById("paypal-sdk");

  if (previous) {
    previous.remove();
  }

  delete window.paypal;
  loaded.currency = currency;
  loaded.promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = "paypal-sdk";
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${currency}&intent=capture`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("paypal"));
    document.body.appendChild(script);
  });

  return loaded.promise;
}
