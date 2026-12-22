/** The product's mark and name. */
export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-base font-semibold tracking-tight">
      <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0">
        <rect width="24" height="24" rx="6" fill="var(--accent)" />
        <path d="M6 8.5h12M6 12.5h7M6 16.5h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {name}
    </span>
  );
}
