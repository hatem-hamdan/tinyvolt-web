import { useEffect, useMemo, useRef, useState } from "react";

export function SearchSelect({ id, name, value, options, onChange, disabled, placeholder, searchPlaceholder, invalid }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef(null);
  const search = useRef(null);
  const filtered = useMemo(() => {
    const text = query.trim();
    return text ? options.filter((option) => option.includes(text)) : options;
  }, [options, query]);

  useEffect(() => {
    function onDoc(event) {
      if (!box.current?.contains(event.target)) {
        setOpen(false);
        setQuery("");
      }
    }

      document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  useEffect(() => {
    if (open) {
      search.current?.focus();
    }
  }, [open]);

  return (
    <div className={`search-select${disabled ? " off" : ""}${invalid ? " is-invalid" : ""}`} ref={box}>
      <input type="hidden" id={id} name={name} value={value} />
      <button
        type="button"
        className="search-select-btn"
        disabled={disabled}
        aria-invalid={invalid ? "true" : undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => {
          if (disabled) {
            return;
          }

          setOpen((current) => !current);
          setQuery("");
        }}
      >
        <span>{value || placeholder}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && !disabled ? (
        <div className="search-select-panel" id={`${id}-list`}>
          <input
            ref={search}
            value={query}
            placeholder={searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="search-select-list">
            {filtered.length === 0 ? (
              <div className="search-select-empty">لا توجد نتائج</div>
            ) : (
              filtered.map((option) => (
                <button
                  type="button"
                  key={option}
                  className={option === value ? "on" : ""}
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  {option}
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
