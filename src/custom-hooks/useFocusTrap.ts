import { RefObject, useEffect } from "react";

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export const getFocusable = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );

/**
 * Traps Tab / Shift+Tab focus inside `containerRef` while `active`, moves focus into the
 * container when activated (unless something inside already has focus) and restores focus
 * to the previously focused element when deactivated.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  { restoreFocus = true, autoFocus = true }: { restoreFocus?: boolean; autoFocus?: boolean } = {}
) {
  useEffect(() => {
    if (!active) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusInitial = () => {
      const container = containerRef.current;
      if (!container || !autoFocus) return;
      if (container.contains(document.activeElement)) return;
      const autoFocusEl = container.querySelector<HTMLElement>("[autofocus], [data-autofocus]");
      const target = autoFocusEl ?? container;
      if (target === container && !container.hasAttribute("tabindex")) {
        container.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    };
    // Wait a frame so portal content is mounted / autoFocus children ran.
    const raf = requestAnimationFrame(focusInitial);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;
      const focusable = getFocusable(container);
      if (!focusable.length) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement as HTMLElement | null;
      const inside = !!current && container.contains(current);
      // Focus is in another overlay (e.g. a Select dropdown opened from this dialog): leave it.
      if (!inside && current?.closest?.("[data-portal]")) return;
      if (event.shiftKey && (current === first || !inside || current === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      if (restoreFocus && previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default useFocusTrap;
