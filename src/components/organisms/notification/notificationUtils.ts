import React, { ReactNode } from "react";

export type NotificationKind = "success" | "error" | "warning" | "info" | "loading" | "default";

/** Derives the notification kind from the icon's className (set by useNotification). */
export const getNotificationKind = (icon: ReactNode): NotificationKind => {
  if (
    React.isValidElement(icon) &&
    typeof icon.props === "object" &&
    icon.props &&
    "className" in icon.props &&
    typeof (icon.props as { className?: unknown }).className === "string"
  ) {
    const className = (icon.props as { className: string }).className;
    if (className.includes("success")) return "success";
    if (className.includes("error")) return "error";
    if (className.includes("warning")) return "warning";
    if (className.includes("info")) return "info";
    if (className.includes("loading")) return "loading";
  }
  return "default";
};

/** Plain text of a ReactNode (for screen reader announcements). */
export const nodeToText = (node: ReactNode): string => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join("");
  if (React.isValidElement(node)) {
    return nodeToText((node.props as { children?: ReactNode }).children);
  }
  return "";
};
