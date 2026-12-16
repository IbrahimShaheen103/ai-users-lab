import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUsers } from "../get-users";
import { lookupProfile, profileId } from "../profile";

type Props = { params: Promise<{ id: string }> };

const loadProfile = cache(async (value: string) => {
  const id = profileId(value);
  if (!id) notFound();
  const profile = lookupProfile(await getUsers(), id);
  if (profile.status === "missing") notFound();
  return profile;
});

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const profile = await loadProfile(id);
  return { title: profile.user?.name || `User ${id}` };
}

export default async function ProfilePage({ params }: Props) {
  const { id } = await params;
  const profile = await loadProfile(id);
  if (profile.status !== "found") {
    return (
      <>
        <h1>User profile</h1>
        <p role="alert" className="my-4">
          {profile.status === "empty" ? "The directory is empty." : "Couldn’t load this profile."}
        </p>
        <a className="shell-control border" href={`/users/${id}`}>Try again</a>
        <Link className="shell-control" href="/users">Back to Users</Link>
      </>
    );
  }
  return <h1>{profile.user.name || `User ${profile.user.id}`}</h1>;
}
