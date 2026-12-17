import Link from "next/link";
import { companyHref, type Company } from "../../companies/companies";
import type { User } from "../get-users";
import { Portrait } from "../user-details";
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
  return (
    <article className={styles.profile}>
      <header className={styles.identity}>
        <Portrait key={user.id} user={user} />
        <div className="min-w-0 flex-1">
          <h1>{name}</h1>
          <p>{user.title || "Not available"}</p>
          {chart && <Link className="underline underline-offset-4" href={chart}>{company.name}</Link>}
        </div>
        <div className="flex flex-wrap gap-2">
          {user.email && <a className="shell-control border" href={`mailto:${user.email}`}>Email</a>}
          {user.phone && <a className="shell-control border" href={`tel:${user.phone.replace(/[^+0-9]/g, "")}`}>Call</a>}
          {chart && (
            <Link className="shell-control border" href={`${chart}?employee=${user.id}`}>
              View org chart
            </Link>
          )}
        </div>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        <Details title="Contact information" fields={[
          ["Email", user.email], ["Phone", user.phone], ["Location", location],
        ]} />
        <Details title="Employment" fields={[
          ["Company", company?.name ?? ""], ["Department", user.department], ["Job title", user.title],
        ]} />
      </div>
      {user.university && <Details title="Education" fields={[["University", user.university]]} />}
    </article>
  );
}
