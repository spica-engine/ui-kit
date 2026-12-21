// Ref-counted body scroll lock shared by every Portal with `lockScroll`.
let lockCount = 0;
let originalOverflow = "";
let originalPaddingRight = "";

export const lockBodyScroll = () => {
  if (typeof document === "undefined") return;
  if (lockCount === 0) {
    const body = document.body;
    originalOverflow = body.style.overflow;
    originalPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    body.style.overflow = "hidden";
  }
  lockCount++;
};

export const unlockBodyScroll = () => {
  if (typeof document === "undefined" || lockCount === 0) return;
  lockCount--;
  if (lockCount === 0) {
    document.body.style.overflow = originalOverflow;
    document.body.style.paddingRight = originalPaddingRight;
  }
};
