"use client";

export function CompanyLoadError() {
  return (
    <>
      <h1>Companies</h1>
      <p role="alert">Couldn’t load companies.</p>
      <button
        type="button"
        className="shell-control mt-4 cursor-pointer border border-[var(--shell-accent)] text-[var(--shell-accent)]"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </>
  );
}
