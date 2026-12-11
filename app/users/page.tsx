import type { Metadata } from "next";
import { Suspense } from "react";
import { UsersDirectory } from "./users-directory";

export const metadata: Metadata = { title: "Users" };

export default function Users() {
  return (
    <>
      <h1 id="users-heading">Users</h1>
      <div className="mt-6">
        <Suspense fallback={<p role="status">Loading users...</p>}>
          <UsersDirectory />
        </Suspense>
      </div>
    </>
  );
}
