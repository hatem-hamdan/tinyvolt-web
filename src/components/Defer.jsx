import { useEffect, useRef, useState } from "react";

export function Defer({ children, delay = 0, whenVisible = false }) {
  const [show, setShow] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (show) {
      return undefined;
    }

    if (whenVisible && ref.current && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setShow(true);
            observer.disconnect();
          }
        },
        { rootMargin: "280px 0px" }
      );
      observer.observe(ref.current);
      return () => observer.disconnect();
    }

    const start = () => setShow(true);

    if (delay) {
      const timer = window.setTimeout(start, delay);
      return () => window.clearTimeout(timer);
    }

    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(idle);
    }

    const timer = window.setTimeout(start, 200);
    return () => window.clearTimeout(timer);
  }, [delay, show, whenVisible]);

  if (whenVisible && !show) {
    return <div ref={ref} aria-hidden="true" />;
  }

  return show ? children : null;
}
