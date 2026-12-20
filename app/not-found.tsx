import Link from "next/link";
import { Leaf } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F8F0] px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#245C3A] text-[#FFB020] mb-6 shadow-md">
        <Leaf className="w-8 h-8" />
      </div>
      <h1 className="font-display text-5xl font-bold text-[#245C3A]">404</h1>
      <p className="mt-2 font-display text-xl font-semibold text-[#17281E]">
        This orchard path doesn&apos;t exist
      </p>
      <p className="mt-1 text-sm text-[#17281E]/65 max-w-sm">
        The page you&apos;re looking for may have moved or is out of season.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-[#245C3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1d4b2f]"
      >
        Back to FreshFruit
      </Link>
    </div>
  );
}
