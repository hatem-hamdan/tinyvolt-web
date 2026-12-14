const CLICK_KEYS = ["ScCid", "sccid", "ttclid"];
const STORE_KEY = "tinyvolt_click_params";

function readStored() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeStored(values) {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(values));
  } catch {
    // private mode
  }
}

export function captureClickParams(search = window.location.search) {
  const params = new URLSearchParams(search);
  const stored = readStored();
  let changed = false;

  for (const key of CLICK_KEYS) {
    const value = params.get(key);
    if (value) {
      stored[key] = value.slice(0, 200);
      changed = true;
    }
  }

  if (changed) {
    writeStored(stored);
  }

  return stored;
}

export function restoreClickParamsToUrl() {
  const stored = captureClickParams();
  const url = new URL(window.location.href);
  let changed = false;

  for (const key of CLICK_KEYS) {
    if (stored[key] && !url.searchParams.get(key)) {
      url.searchParams.set(key, stored[key]);
      changed = true;
    }
  }

  if (changed) {
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }

  return stored;
}

export function withClickParams(path) {
  const stored = captureClickParams();
  const url = new URL(path, window.location.origin);
  const current = new URLSearchParams(window.location.search);

  for (const key of ["lang", ...CLICK_KEYS]) {
    const value = current.get(key) || stored[key];
    if (value && !url.searchParams.get(key)) {
      url.searchParams.set(key, value);
    }
  }

  return `${url.pathname}${url.search}${url.hash}`;
}
