import { getUsers } from "./get-users";
import { UsersTable } from "./users-table";

export async function UsersDirectory() {
  const users = await getUsers();

  if (users === null) {
    return <p role="alert">Couldn’t load users. Refresh the page to try again.</p>;
  }

  if (users.length === 0) {
    return <p>No users found.</p>;
  }

  return <UsersTable users={users} />;
}
