export default function ShopLoading() {
  return (
    <div className="min-h-screen bg-[#F8F8F0] animate-pulse">
      <div className="h-16 bg-white/80 border-b border-[#245C3A]/10" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="h-10 w-64 rounded-xl bg-[#245C3A]/15" />
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-9 w-24 rounded-full bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
