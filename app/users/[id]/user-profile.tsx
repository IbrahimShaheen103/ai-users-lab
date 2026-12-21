import Link from "next/link";
import { companyHref, type Company } from "../../companies/companies";
import type { User } from "../get-users";
import { Portrait } from "../user-details";
import { colleagues } from "../profile";
import { ProfileLink } from "../profile-link";
import { Favorite, Memberships } from "../../saved/controls";
import { ProfileActions } from "./profile-actions";
import styles from "./profile.module.css";

function Details({ title, fields }: { title: string; fields: [string, string][] }) {
  return (
    <section className={styles.card}>
      <h2>{title}</h2>
      <dl className="mt-5 grid gap-4">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "Not available"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function UserProfile({ user, name, company }: { user: User; name: string; company?: Company }) {
  const location = [user.city, user.state, user.country].filter(Boolean).join(", ");
  const chart = company && companyHref(company.name);
  const people = colleagues(company, user);
  return (
    <article className={styles.profile}>
      <ProfileActions key={user.id} id={user.id} />
      <header className={styles.identity}>
        <Portrait key={user.id} user={user} />
        <div className="min-w-0 flex-1">
          <h1>{name}</h1>
          <p>{user.title || "Not available"}</p>
          {chart && <Link className="underline underline-offset-4" href={chart}>{company.name}</Link>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Favorite id={user.id} name={name} />
          {user.email && <a className="shell-control border" href={`mailto:${user.email}`}>Email</a>}
          {user.phone && <a className="shell-control border" href={`tel:${user.phone.replace(/[^+0-9]/g, "")}`}>Call</a>}
          {chart && (
            <Link className="shell-control border" href={`${chart}?employee=${user.id}`}>
              View org chart
            </Link>
          )}
        </div>
      </header>
      <div className={styles.card}><Memberships id={user.id} name={name} /></div>
      <div className="grid gap-5 md:grid-cols-2">
        <Details title="Contact information" fields={[
          ["Email", user.email], ["Phone", user.phone], ["Location", location],
        ]} />
        <Details title="Employment" fields={[
          ["Company", company?.name ?? ""], ["Department", user.department], ["Job title", user.title],
        ]} />
      </div>
      {user.university && <Details title="Education" fields={[["University", user.university]]} />}
      {chart && people.length > 0 && (
        <section aria-labelledby="colleagues">
          <div className="mb-3 flex flex-wrap items-center justify-between">
            <h2 id="colleagues">Colleagues</h2>
            <Link className="shell-control underline" href={chart}>View company</Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {people.map(person => (
              <li key={person.id}>
                <ProfileLink id={person.id} className={`${styles.card} grid h-full gap-2 hover:underline`}>
                  <Portrait user={person} />
                  <strong>{person.name || `User ${person.id}`}</strong>
                  <span className="text-sm text-foreground">{person.title || "Not available"}</span>
                  <span className="sr-only">User {person.id}</span>
                </ProfileLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
