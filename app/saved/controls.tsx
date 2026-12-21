"use client";

import Link from "next/link";
import { useState } from "react";
import { useSaved } from "./provider";
import type { SavedList } from "./contract";
import styles from "./saved.module.css";

type Person = { id: number; name: string };

export function Favorite({ id, name }: Person) {
  const { state, store } = useSaved();
  const pressed = state.favorites.members.includes(id);
  return (
    <button type="button" className={`shell-control border ${styles.favorite}`}
      aria-pressed={pressed} disabled={state.loading} onClick={() => store.toggleFavorite(id)}>
      <span aria-hidden="true">{pressed ? "★" : "☆"}</span>
      Favorite<span className="sr-only"> {name} (ID {id})</span>
    </button>
  );
}

export function ListForm({ list, done }: { list?: SavedList; done?: () => void }) {
  const { store } = useSaved();
  const [error, setError] = useState("");
  return (
    <form className={styles.row} onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const name = String(new FormData(form).get("name"));
      const result = list ? store.renameList(list.id, name) : store.createList(name);
      if (!result.ok) {
        setError(result.error === "blank" ? "Enter a list name." : "That list name is already in use.");
        return;
      }
      setError("");
      form.reset();
      done?.();
    }}>
      <input className="shell-control border" name="name" defaultValue={list?.name}
        aria-label={list ? "New list name" : "List name"} placeholder="List name"
        aria-invalid={!!error} onChange={() => setError("")} />
      <button className="shell-control border" type="submit">{list ? "Save name" : "Create list"}</button>
      {done && <button className="shell-control" type="button" onClick={done}>Cancel</button>}
      {error && <p role="alert" className="w-full">{error}</p>}
    </form>
  );
}

export function Memberships({ id, name }: Person) {
  const { state, store } = useSaved();
  return (
    <fieldset className={styles.memberships} disabled={state.loading}>
      <legend>Custom lists for {name || `User ${id}`}</legend>
      <div className={styles.row}>
        {state.lists.map(list => (
          <label key={list.id} className="shell-control border gap-2">
            <input type="checkbox" checked={list.members.includes(id)}
              onChange={event => event.target.checked ? store.addMember(list.id, id) : store.removeMember(list.id, id)} />
            {list.name}
          </label>
        ))}
        <Link href="/saved" className="shell-control underline">Manage saved lists</Link>
      </div>
      <ListForm />
    </fieldset>
  );
}
