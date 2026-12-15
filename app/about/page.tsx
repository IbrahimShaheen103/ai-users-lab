import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About" };

const steps = [
  {
    title: "Find a person",
    description: "Open Users and look for a familiar name or company in the directory.",
  },
  {
    title: "Compare profiles",
    description: "If two people share a name, compare their companies and email addresses to tell them apart.",
  },
  {
    title: "Check contact details",
    description: "Copy the email address into the To field of a draft. These are sample contacts, so leave the message unsent.",
  },
];

export default function About() {
  return (
    <article className="grid items-start gap-10 md:grid-cols-2 md:gap-16 md:py-12">
      <div>
        <h1>About AI Users Lab</h1>
        <p className="text-lg leading-relaxed">
          AI Users Lab is a practice directory for learning how to find and
          compare people. The profiles come from DummyJSON, a source of sample
          data.
        </p>
        <Link
          className="shell-control mt-5 text-[var(--shell-accent)] underline underline-offset-4"
          href="/users"
        >
          Explore Users
        </Link>
      </div>
      <ol className="divide-y divide-[var(--shell-border)] rounded-3xl border border-[var(--shell-border)] bg-[var(--shell-surface)] px-6 shadow-sm">
        {steps.map(({ title, description }) => (
          <li key={title} className="py-6">
            <h2 className="mb-2 text-xl font-semibold text-[var(--shell-accent)]">{title}</h2>
            <p>{description}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}
