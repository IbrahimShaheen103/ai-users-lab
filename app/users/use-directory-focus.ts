import { useCallback, useRef, type FocusEvent, type RefObject } from "react";

export function useDirectoryFocus(heading: RefObject<HTMLHeadingElement | null>) {
  const focused = useRef<HTMLElement | null>(null);

  const observe = useCallback((container: HTMLDivElement | null) => {
    if (!container) return;
    let width = container.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === container.clientWidth) return;
      width = container.clientWidth;
      const control = focused.current;
      if (!control || !container.contains(control)) return;

      // Rows reflow into cards in place. Only sort and page controls disappear.
      let destination: HTMLElement | null = control;
      if (!control.getClientRects().length) {
        if (control.hasAttribute("data-sort")) {
          destination = container.querySelector("[data-sort-controls] select");
        } else if (control.closest("[data-sort-controls]")) {
          destination = container.querySelector("[aria-sort] [data-sort]");
        } else {
          destination = null;
        }
        destination ??= heading.current;
        destination?.focus({ preventScroll: true });
      }
      destination?.scrollIntoView({ block: "nearest" });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [heading]);

  return {
    ref: observe,
    onFocusCapture(event: FocusEvent<HTMLDivElement>) {
      focused.current = event.target;
    },
    onBlurCapture(event: FocusEvent<HTMLDivElement>) {
      // A layout change can blur a hidden control before ResizeObserver runs.
      if (event.relatedTarget || event.target.getClientRects().length) focused.current = null;
    },
  };
}
