import { useEffect, useRef } from "react";

/**
 * Stack of Escape handlers for overlays (Modal, Drawer, Popover, Select…).
 * Only the most recently opened overlay handles Escape, so pressing Escape inside a
 * dropdown that lives in a modal closes the dropdown, not the modal.
 */
type Entry = { id: number; handler: (event: KeyboardEvent) => void };
const stack: Entry[] = [];
let counter = 0;
let attached = false;

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const top = stack[stack.length - 1];
  if (!top) return;
  event.preventDefault();
  top.handler(event);
};

const attach = () => {
  if (attached || typeof document === "undefined") return;
  document.addEventListener("keydown", onKeyDown);
  attached = true;
};

const detach = () => {
  if (!attached || stack.length) return;
  document.removeEventListener("keydown", onKeyDown);
  attached = false;
};

export function useEscapeKey(enabled: boolean, handler: (event: KeyboardEvent) => void) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return;
    const entry: Entry = { id: ++counter, handler: (e) => handlerRef.current(e) };
    stack.push(entry);
    attach();
    return () => {
      const idx = stack.findIndex((e) => e.id === entry.id);
      if (idx !== -1) stack.splice(idx, 1);
      detach();
    };
  }, [enabled]);
}

export default useEscapeKey;
