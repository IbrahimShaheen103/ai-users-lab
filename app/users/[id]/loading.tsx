export default function LoadingProfile() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading profile…</span>
      <div className="h-24 w-24 rounded-full bg-[var(--shell-active)]" />
      <div className="h-8 w-2/3 rounded-lg bg-[var(--shell-active)]" />
      <div className="h-48 rounded-2xl bg-[var(--shell-hover)]" />
    </div>
  );
}
