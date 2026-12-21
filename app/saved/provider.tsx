"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { FAVORITES, type SavedStore } from "./contract";
import { createSavedStore } from "./store";

const serverSnapshot = createSavedStore(FAVORITES).getState;
const Context = createContext<SavedStore | null>(null);

export function useSaved() {
  const store = useContext(Context);
  if (!store) throw new Error("Missing SavedProvider");
  const state = useSyncExternalStore(store.subscribe, store.getState, serverSnapshot);
  return { store, state };
}

function StorageWarning() {
  const { state } = useSaved();
  return state.storageWarning && (
    <p role="alert" className="mb-5 rounded-xl border p-4">
      {state.storageWarning === "read" ? "Cannot read saved lists." : "Cannot save changes to this browser."}
      {" "}You can keep editing, but changes may be lost on reload.
    </p>
  );
}

export function SavedProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createSavedStore(FAVORITES));
  useEffect(() => store.load(), [store]);
  return (
    <Context value={store}>
      <StorageWarning />
      {children}
    </Context>
  );
}
