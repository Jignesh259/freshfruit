export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F8F8F0] animate-pulse">
      <div className="h-16 bg-white/80 border-b border-[#245C3A]/10" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="h-80 rounded-3xl bg-[#245C3A]/15" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
