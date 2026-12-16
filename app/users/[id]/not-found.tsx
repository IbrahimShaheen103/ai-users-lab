import Link from "next/link";

export default function ProfileNotFound() {
  return (
    <>
      <h1>Profile not found</h1>
      <p className="my-4">This person is unavailable in the directory.</p>
      <Link className="shell-control border" href="/users">Back to Users</Link>
    </>
  );
}
