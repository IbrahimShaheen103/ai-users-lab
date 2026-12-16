export function CompanyLoadError() {
  return (
    <>
      <h1>Companies</h1>
      <p role="alert">Couldn’t load companies.</p>
      <form method="get" className="mt-4">
        <button className="shell-control cursor-pointer border border-[var(--shell-accent)] text-[var(--shell-accent)]">
          Try again
        </button>
      </form>
    </>
  );
}
