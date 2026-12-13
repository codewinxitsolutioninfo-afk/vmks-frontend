import PatientProfile from "./profile";

// The profile loads its own data (from the backend, or sample data in demo mode),
// so any patient id works here, including new patients from the database.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PatientProfile id={id} />;
}
