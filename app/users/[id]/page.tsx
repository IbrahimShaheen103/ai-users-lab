import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUsers } from "../get-users";
import { lookupProfile, profileId } from "../profile";
import { profilePath } from "../profile-navigation";
import { companyHref, groupCompanies } from "../../companies/companies";
import { UserProfile } from "./user-profile";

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
  return { title: profile.name ?? "User profile" };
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
        <a className="shell-control border" href={profilePath(id)}>Try again</a>
        <Link className="shell-control" href="/users">Back to Users</Link>
      </>
    );
  }
  const href = companyHref(profile.user.company);
  const company = href ? groupCompanies(profile.users).find(item => companyHref(item.name) === href) : undefined;
  return <UserProfile user={profile.user} name={profile.name} company={company} />;
}
