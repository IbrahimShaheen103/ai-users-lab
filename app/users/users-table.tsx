import type { User } from "./get-users";

type UsersTableProps = {
  users: readonly User[];
};

export function UsersTable({ users }: UsersTableProps) {
  return (
    <div
      aria-labelledby="users-heading"
      className="overflow-x-auto rounded-lg border border-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead className="bg-foreground/5">
          <tr>
            <th scope="col" className="px-4 py-3">Name</th>
            <th scope="col" className="px-4 py-3">Email</th>
            <th scope="col" className="px-4 py-3">Company</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-t border-foreground/15 even:bg-foreground/3">
              <th scope="row" className="px-4 py-3 font-medium">{user.name || "Not available"}</th>
              <td className="px-4 py-3 whitespace-nowrap">{user.email || "Not available"}</td>
              <td className="px-4 py-3">{user.company || "Not available"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
