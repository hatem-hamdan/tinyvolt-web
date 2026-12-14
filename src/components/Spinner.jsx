export function Spinner({ label }) {
  return (
    <div className="wait" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </div>
  );
}

export function WaitScreen({ label }) {
  return (
    <div className="wait-screen">
      <Spinner label={label} />
    </div>
  );
}
