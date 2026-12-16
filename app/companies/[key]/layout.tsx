import Link from "next/link";

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Link
        href="/companies"
        className="shell-control -ml-3 mb-3 gap-2 text-[var(--shell-accent)]"
      >
        <span aria-hidden="true">←</span> Back to Companies
      </Link>
      {children}
    </>
  );
}
