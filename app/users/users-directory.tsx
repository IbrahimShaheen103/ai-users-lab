import { getUsers } from "./get-users";
import { DirectoryView } from "./directory-view";

export async function UsersDirectory() {
  const directory = await getUsers();
  if (!directory) return <p role="alert">Couldn’t load users. Refresh the page to try again.</p>;
  if (!directory.users.length) return <p>No users available yet</p>;
  return <DirectoryView {...directory} />;
}
