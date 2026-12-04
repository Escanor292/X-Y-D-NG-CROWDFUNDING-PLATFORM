export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="h-10 w-64 animate-pulse rounded-2xl bg-gray-200" />
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-3xl bg-white" />
        ))}
      </div>
      <div className="mt-6 h-96 animate-pulse rounded-3xl bg-white" />
    </div>
  );
}
