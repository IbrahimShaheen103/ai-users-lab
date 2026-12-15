import { getUsers } from "./get-users";
import { DirectoryView } from "./directory-view";

export async function UsersDirectory() {
  const directory = await getUsers();
  return <DirectoryView directory={directory} />;
}
