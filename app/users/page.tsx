import type { Metadata } from "next";
import { Suspense } from "react";
import { UsersDirectory } from "./users-directory";
import { LoadingUsers } from "./loading-users";

export const metadata: Metadata = { title: "Users" };

export default function Users() {
  return (
    <>
      <h1 id="users-heading">Users</h1>
      <div className="mt-6">
        <Suspense fallback={<LoadingUsers />}>
          <UsersDirectory />
        </Suspense>
      </div>
    </>
  );
}
