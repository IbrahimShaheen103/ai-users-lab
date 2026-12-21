import { Suspense } from "react";
import { getUsers } from "../users/get-users";
import { SavedLists } from "./saved-lists";

export const metadata = { title: "Saved Lists" };

async function Lists() {
  const directory = await getUsers();
  return <SavedLists users={directory?.users.map(({ id, name }) => ({ id, name })) ?? null} />;
}

export default function SavedPage() {
  return (
    <>
      <h1>Saved Lists</h1>
      <p>Favorite people or add them to custom lists from their profile or directory details.</p>
      <Suspense fallback={<p role="status">Loading directory…</p>}>
        <Lists />
      </Suspense>
    </>
  );
}
