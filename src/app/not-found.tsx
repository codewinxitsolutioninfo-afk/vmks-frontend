import Link from "next/link";
export default function NotFound() {
  return <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center"><h1 className="text-3xl font-bold">Page not found</h1><Link href="/dashboard" className="font-semibold text-brand-700">Go to dashboard</Link></div>;
}
