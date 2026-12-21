import { createContext } from "react";

/** Lets Modal.Header expose its id so the dialog is labelled by its header. */
export const ModalContext = createContext<{ titleId?: string; registerTitle?: () => void }>({});
