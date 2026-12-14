export default function NotFound() {
  return (
    <main className="mx-auto max-w-340 px-4 pt-16 pb-24 sm:px-6">
      <div className="max-w-xl animate-pop border-3 border-ink bg-panel p-8 shadow-[10px_10px_0_var(--ink)]">
        <span className="font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] text-ink2 uppercase">404</span>
        <h1 className="mt-2 text-[clamp(36px,5vw,56px)]/[0.95] uppercase">Not found</h1>
        <p className="mt-4 text-lg text-ink2">
          There’s no page here, or Taberu has no anime with this ID. Check the address and try again.
        </p>
      </div>
    </main>
  );
}
