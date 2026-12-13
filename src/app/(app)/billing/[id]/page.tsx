import { notFound } from "next/navigation";
import { INVOICES } from "@/lib/mock-data";
import Receipt from "./receipt";

export function generateStaticParams() { return INVOICES.map((i) => ({ id: i.id })); }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!INVOICES.some((i) => i.id === id)) notFound();
  return <Receipt id={id} />;
}
