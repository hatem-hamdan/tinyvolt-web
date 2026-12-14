import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { getAdminActivity } from "../api/orderApi";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";

export function AdminActivityPage() {
  const { session, setAuthOpen } = useStore();
  const [visits, setVisits] = useState([]);
  const [cartEvents, setCartEvents] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(session?.role === "Admin");

  useEffect(() => {
    if (session?.role !== "Admin") {
      return undefined;
    }

    let active = true;
    setLoading(true);

    getAdminActivity()
      .then((response) => {
        if (!active) {
          return;
        }

        setVisits(response.data?.visits || []);
        setCartEvents(response.data?.cartEvents || []);
      })
      .catch((error) => {
        if (active) {
          setMessage(errorMessage(error, "Could not load activity."));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [session]);

  if (!session) {
    return (
      <section className="receipt">
        <h2>Visitors and bag</h2>
        <p className="muted">Sign in with an admin account.</p>
        <button type="button" className="primary" onClick={() => setAuthOpen(true)}>
          Sign in
        </button>
      </section>
    );
  }

  if (session.role !== "Admin") {
    return (
      <section className="receipt">
        <h2>Visitors and bag</h2>
        <p className="muted">This page is for the store admin.</p>
        <Link className="text-button" to="/">
          ← Back to store
        </Link>
      </section>
    );
  }

  return (
    <section className="receipt">
      <Link className="text-button" to="/">
        ← Back to store
      </Link>
      <h2 className="page-heading">Visitors and bag</h2>
      <p className="muted">The latest 100 visits and add-to-bag actions.</p>
      {message ? <p className="form-error">{message}</p> : null}
      {loading ? <Spinner label="Loading activity…" /> : null}
      <h3>Who opened the site</h3>
      {!loading && visits.length === 0 ? <p className="muted">No visits yet.</p> : null}
      <div className="orders">
        {visits.map((visit) => (
          <article className="order-card" key={visit.visitID}>
            <b>
              {visit.ipAddress}
              {isMine(visit) ? <span className="you-badge">You</span> : null}
            </b>
            <div className="small">{formatWhen(visit.createdAt)}</div>
          </article>
        ))}
      </div>
      <h3>Who added an item to the bag</h3>
      {!loading && cartEvents.length === 0 ? <p className="muted">No bag activity yet.</p> : null}
      <div className="orders">
        {cartEvents.map((row) => (
          <article className="order-card" key={row.cartEventID}>
            <b>
              {row.color} · {row.capacity} × {row.quantity}
            </b>
            <div className="small">
              {row.ipAddress || "unknown"}
              {row.isMine ? <span className="you-badge">You</span> : null}
            </div>
            <div className="small">{row.email || "Guest"}</div>
            <div className="small">{formatWhen(row.createdAt)}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

function formatWhen(value) {
  const text = String(value || "");
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return date.toLocaleString();
}
