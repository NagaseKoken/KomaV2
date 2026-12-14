"use client";

export default function AnimeError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-340 px-4 pt-16 pb-24 sm:px-6">
      <div role="alert" className="max-w-xl border-3 border-ink bg-panel p-8 shadow-[10px_10px_0_var(--ink)]">
        <h1 className="text-[clamp(36px,5vw,56px)]/[0.95] uppercase">Couldn&rsquo;t reach Taberu</h1>
        <p className="mt-4 text-lg text-ink2">
          The anime service didn&rsquo;t answer, so this page couldn&rsquo;t load. It&rsquo;s usually brief.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 inline-flex h-13 items-center border-3 border-ink bg-panel px-5.5 text-[15px]/none font-bold tracking-[0.06em] text-ink uppercase shadow-[4px_4px_0_var(--ink)] transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-0.5 hover:shadow-[6px_6px_0_var(--ink)] active:translate-0.5 active:shadow-[1px_1px_0_var(--ink)]"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
