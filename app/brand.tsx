import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand shell-control">
      <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className="brand-icon">
        <path d="M17 8 8.5 13v8l8.5 5 8.5-5v-8L17 8Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8.5 13 17 18l8.5-5M17 18v8" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17" cy="18" r="2.5" fill="currentColor" />
      </svg>
      <span>AI Users <span className="brand-accent">Lab</span></span>
    </Link>
  );
}
