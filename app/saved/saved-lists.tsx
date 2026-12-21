"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { profilePath } from "../users/profile-navigation";
import { FAVORITES, type SavedList, type DirectoryStatus } from "./contract";
import { ListForm } from "./controls";
import { useSaved } from "./provider";
import styles from "./saved.module.css";

function ManageList({ list }: { list: SavedList }) {
  const { store } = useSaved();
  const [editing, setEditing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  if (editing) return <ListForm list={list} done={() => setEditing(false)} />;
  return (
    <>
      <button className="shell-control border" onClick={() => setEditing(true)}>Rename</button>
      <button className="shell-control border" onClick={() => dialog.current?.showModal()}>Delete</button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={title}>
        <h3 id={title} className="text-xl font-semibold">Delete {list.name}?</h3>
        <p className="my-4">This removes the list and its memberships. Other lists will stay intact.</p>
        <div className={styles.row}>
          <button className="shell-control border" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="shell-control border" onClick={() => {
            dialog.current?.close();
            store.deleteList(list.id);
          }}>Confirm deletion</button>
        </div>
      </dialog>
    </>
  );
}

type Person = { id: number; name: string };

export function SavedLists({ users }: { users: Person[] | null }) {
  const { state, store } = useSaved();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const names = useMemo(() => new Map(users?.map(user => [user.id, user.name])), [users]);
  const directory = useMemo<DirectoryStatus>(() => {
    if (pending) return { status: "loading" };
    if (!users) return { status: "error" };
    return { status: "ready", ids: new Set(names.keys()) };
  }, [pending, users, names]);

  useEffect(() => {
    store.setDirectory(directory);
  }, [store, directory]);

  if (state.loading || state.directory !== directory || pending) {
    return <p role="status">Loading saved lists…</p>;
  }
  return (
    <div className="mt-6 grid min-w-0 gap-6">
      <div className={styles.row}>
        <ListForm />
        <Link className="shell-control underline" href="/users">Browse users</Link>
      </div>
      {!users && (
        <div className={styles.row}>
          <p role="alert">Could not load the directory. Saved memberships are unchanged.</p>
          <button className="shell-control border" onClick={() => startTransition(() => router.refresh())}>
            Try again
          </button>
        </div>
      )}
      {[state.favorites, ...state.lists].map(list => (
        <section key={list.id} aria-label={list.name} className={styles.card}>
          <div className={styles.row}>
            <h2 className="mr-auto text-xl font-semibold">{list.name}</h2>
            {list.id !== FAVORITES && <ManageList list={list} />}
          </div>
          {!list.members.length ? <p className="mt-3">No members yet.</p> : (
            <ul className="mt-4">
              {list.members.map(id => {
                const missing = state.unavailable.includes(id);
                return (
                  <li key={id} className={styles.row}>
                    {!users ? <span>User ID {id}</span> : missing
                      ? <span>Unavailable member (ID {id})</span>
                      : <Link className="shell-control underline" href={profilePath(id)}>
                          {names.get(id) || "User"} (ID {id})
                        </Link>}
                    <button className="shell-control border" onClick={() => missing
                      ? store.removeUnavailable(list.id, id) : store.removeMember(list.id, id)}>
                      Remove<span className="sr-only"> ID {id} from {list.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
