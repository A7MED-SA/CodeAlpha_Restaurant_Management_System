export function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-secondary-50 p-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 h-6 w-48 animate-pulse rounded bg-secondary-200" />
        <div className="mb-4 flex gap-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-9 w-20 animate-pulse rounded-full bg-secondary-200"
            />
          ))}
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-start gap-4 rounded-lg bg-white p-4 shadow-sm"
            >
              <div className="h-16 w-16 animate-pulse rounded-md bg-secondary-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-secondary-200" />
                <div className="h-3 w-full animate-pulse rounded bg-secondary-200" />
                <div className="h-4 w-12 animate-pulse rounded bg-secondary-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}