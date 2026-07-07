export function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-sand-stone bg-hieroglyph-pattern p-6">
      <div className="mx-auto max-w-3xl animate-pulse">
        <div className="mb-8 h-8 w-48 rounded-none bg-secondary-300/50" />
        <div className="mb-6 flex gap-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-10 w-24 rounded-none bg-secondary-300/40"
            />
          ))}
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-start gap-4 rounded-none bg-white p-5 border-2 border-secondary-200/60 shadow-xs"
            >
              <div className="h-16 w-16 rounded-none bg-secondary-200/60" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-3/4 rounded-none bg-secondary-200/60" />
                <div className="h-3 w-full rounded-none bg-secondary-200/60" />
                <div className="h-4 w-16 rounded-none bg-secondary-200/60" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}