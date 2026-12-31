export default function LoadingAudit() {
  return (
    <div className="animate-pulse">
      <div className="mb-5 h-7 w-36 rounded bg-fill" />
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="h-12 border-b border-line-soft bg-canvas/60" />
        {Array.from({ length: 9 }).map((_, index) => (
          <div key={index} className="flex gap-4 border-b border-line-hair px-4 py-3.5">
            <div className="h-3.5 w-32 rounded bg-subtle" />
            <div className="h-3.5 w-28 rounded bg-subtle" />
            <div className="h-3.5 w-16 rounded bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}
