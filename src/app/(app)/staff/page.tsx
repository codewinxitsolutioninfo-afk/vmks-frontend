"use client";
import { useState } from "react";
import { Pencil, Plus, UserCheck, UserX } from "lucide-react";
import { Avatar, Badge, Button, ConfirmDialog, DataState, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { hue, type ApiStaff } from "@/lib/mappers";
import { ROLE_LABEL, ROLES, type CenterRole } from "@/lib/permissions";
import { useRole } from "@/lib/role";
import { useAccess, useApi, useSave } from "@/lib/use-api";

type Form = { id?: string; name: string; email: string; phone: string; role: CenterRole; password: string };

export default function StaffPage() {
  const may = useAccess();
  const { user } = useRole();
  const canEdit = may("staff", "full");
  const { saving, save } = useSave();
  const staff = useApi<ApiStaff[]>(may("staff") ? "/staff" : null, []);
  const [form, setForm] = useState<Form | null>(null);
  const [off, setOff] = useState<ApiStaff | null>(null);
  const set = (x: Partial<Form>) => setForm((f) => f && { ...f, ...x });

  async function submit() {
    if (!form) return;
    const json = { name: form.name.trim(), email: form.email.trim(), role: form.role, phone: form.phone.trim() || (form.id ? "" : undefined), password: form.password || undefined };
    const ok = await save(async () => {
      await api(form.id ? `/staff/${form.id}` : "/staff", { method: form.id ? "PATCH" : "POST", json });
      await staff.reload();
    }, form.id ? "Staff member updated" : "Staff member added. Give them their email and password.");
    if (ok) setForm(null);
  }
  const setActive = (s: ApiStaff, active: boolean) => save(async () => {
    await api(`/staff/${s.id}`, { method: "PATCH", json: { active } });
    await staff.reload();
  }, active ? "Staff member can sign in again" : "Staff member deactivated");
  const ready = form && form.name.trim().length > 1 && form.email.includes("@") && (form.id ? !form.password || form.password.length >= 8 : form.password.length >= 8);

  return (
    <div>
      <PageHeader title="Staff" subtitle={`${staff.data.filter((s) => s.active).length} active staff members`}
        actions={canEdit && <Button onClick={() => setForm({ name: "", email: "", phone: "", role: "DOCTOR", password: "" })}><Plus className="size-5" />Add staff</Button>} />
      <DataState of={[staff]} empty={!staff.data.length && "No staff yet."}>
        <Table head={["Name", "Role", "Mobile", "Email", "Status", ""]}>
          {staff.data.map((s) => (
            <tr key={s.id}>
              <Td><span className="flex items-center gap-3 font-semibold"><Avatar name={s.name} hue={hue(s.id)} size={36} />{s.name}</span></Td>
              <Td><Badge tone="teal">{ROLE_LABEL[s.role]}</Badge></Td><Td className="whitespace-nowrap">{s.phone || "—"}</Td><Td className="text-muted">{s.email}</Td>
              <Td><StatusBadge status={s.active ? "Active" : "Inactive"} /></Td>
              <Td>{canEdit && <div className="flex justify-end gap-1">
                <button aria-label={`Edit ${s.name}`} onClick={() => setForm({ id: s.id, name: s.name, email: s.email, phone: s.phone ?? "", role: s.role, password: "" })} className="rounded-lg p-2 hover:bg-soft"><Pencil className="size-5" /></button>
                {s.id === user.id ? null : s.active
                  ? <button aria-label={`Deactivate ${s.name}`} onClick={() => setOff(s)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><UserX className="size-5" /></button>
                  : <button aria-label={`Activate ${s.name}`} disabled={saving} onClick={() => setActive(s, true)} className="rounded-lg p-2 text-brand-700 hover:bg-soft"><UserCheck className="size-5" /></button>}
              </div>}</Td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit staff member" : "Add staff member"}
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit} disabled={!ready || saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required className="sm:col-span-2"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Role" hint="Decides which menus they see"><Select disabled={form.id === user.id} value={form.role} onChange={(e) => set({ role: e.target.value as CenterRole })} options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))} /></Field>
            <Field label="Mobile"><Input inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
            <Field label="Email" required hint="They sign in with this"><Input type="email" autoComplete="off" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
            <Field label={form.id ? "New password" : "Password"} required={!form.id} hint={form.id ? "Leave empty to keep the old one" : "At least 8 characters"}><Input type="password" autoComplete="new-password" value={form.password} onChange={(e) => set({ password: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!off} onClose={() => setOff(null)} title={`Deactivate ${off?.name}?`} confirmLabel="Yes, deactivate"
        message="They will not be able to log in. Their past records stay in the system." onConfirm={() => { if (off) setActive(off, false); }} />
    </div>
  );
}
