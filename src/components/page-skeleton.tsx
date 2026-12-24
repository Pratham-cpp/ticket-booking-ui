export function PageSkeleton({ slow = false }: { slow?: boolean }) {
  return (
    <>
      <p role="status" className={slow ? "mb-6 animate-rise text-muted" : "sr-only"}>
        {slow ? "The server is waking up. This can take a minute or two." : "Loading"}
      </p>
      <div aria-hidden className="animate-shimmer">
        <div className="h-40 rounded-3xl bg-line sm:h-52" />
        <div className="mt-8 h-72 rounded-3xl bg-line" />
      </div>
    </>
  );
}
