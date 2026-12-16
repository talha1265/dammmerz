import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-extrabold text-slate-900">404</h1>
        <p className="text-sm text-slate-500">Page not found.</p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
          >
            Back to Home
          </Link>
          <Link
            href="/dashboard"
            className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
