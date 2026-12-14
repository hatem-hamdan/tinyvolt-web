import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { t } from "../../i18n";

export function AccountMenu({ onClose }) {
  const { session, signOut } = useStore();

  return (
    <div className="account-menu">
      <div className="who">
        <b>{session.name}</b>
        <span className="small">{session.email}</span>
      </div>
      <Link to="/orders" onClick={onClose}>
        {t("Your orders")}
      </Link>
      {session.role === "Admin" ? (
        <Link to="/admin" onClick={onClose}>
          {t("Admin board")}
        </Link>
      ) : null}
      <button
        type="button"
        onClick={() => {
          signOut();
          onClose();
        }}
      >
        {t("Sign out")}
      </button>
    </div>
  );
}
