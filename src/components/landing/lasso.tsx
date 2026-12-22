const PATH = "M3 6C24 -1 78 -1 97 3c4 14 4 78 1 93C76 101 24 101 2 97 -1 78 -1 22 2 5 9 1 22 0 34 1";

/** The hand-drawn selection around an area; fills its positioned parent. */
export function Lasso() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="block size-full animate-lasso overflow-visible motion-reduce:animate-none">
      <path d={PATH} fill="var(--accent)" fillOpacity={0.12} stroke="#fff" strokeWidth={9} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      <path d={PATH} fill="none" stroke="var(--accent)" strokeWidth={5} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}
