export default function LoadingRequests() {
  return (
    <div className="animate-pulse">
      <div className="mb-5 h-7 w-40 rounded bg-fill" />
      <div className="mb-4 h-4 w-72 rounded bg-subtle" />
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="h-12 border-b border-line-soft bg-canvas/60" />
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-line-hair px-4 py-3.5">
            <div className="h-3.5 w-56 rounded bg-subtle" />
            <div className="h-3.5 w-24 rounded bg-subtle" />
            <div className="ms-auto h-5 w-16 rounded bg-subtle" />
            <div className="h-3.5 w-20 rounded bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}
