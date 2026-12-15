import { getUsers } from "./get-users";
import { UsersTable } from "./users-table";
import styles from "./directory.module.css";

export async function UsersDirectory() {
  const directory = await getUsers();
  if (!directory) return <p role="alert">Couldn’t load users. Refresh the page to try again.</p>;
  const { users, excluded } = directory;
  if (!users.length) return <p>No users available yet</p>;
  return (
    <div className={styles.directory}>
      <p role="status">{users.length} users</p>
      {excluded > 0 && <p role="status">{excluded} records unavailable</p>}
      <UsersTable users={users} />
    </div>
  );
}
