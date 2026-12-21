export const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  const wrapper = fullScreen
    ? 'flex min-h-[60vh] flex-col items-center justify-center gap-3'
    : 'flex flex-col items-center justify-center gap-2 py-10';

  return (
    <div className={wrapper} role="status" aria-live="polite">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-navy/15 border-t-gold" />
      <p className="text-sm font-medium text-navy/70">{label}</p>
    </div>
  );
};

export const CardSkeleton = ({ count = 3 }) => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="card-surface overflow-hidden p-4 animate-pulse"
      >
        <div className="h-48 w-full rounded-xl bg-navy/10" />
        <div className="mt-4 h-5 w-2/3 rounded bg-navy/10" />
        <div className="mt-2 h-4 w-full rounded bg-navy/10" />
        <div className="mt-4 flex justify-between">
          <div className="h-6 w-20 rounded bg-navy/10" />
          <div className="h-9 w-28 rounded-lg bg-navy/10" />
        </div>
      </div>
    ))}
  </div>
);
