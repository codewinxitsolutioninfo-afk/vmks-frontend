"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Avatar, Badge, Button, ConfirmDialog, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td } from "@/components/ui";
import { useToast } from "@/components/toast";
import { STAFF } from "@/lib/mock-data";

const ROLES = ["Admin", "Accountant / Partner", "Doctor", "Counsellor", "Nurse"];

export default function StaffPage() {
  const toast = useToast();
  const [staff, setStaff] = useState(STAFF);
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<string | null>(null);
  return (
    <div>
      <PageHeader title="Staff" subtitle={`${staff.filter((s) => s.active).length} active staff members`} actions={<Button onClick={() => setOpen(true)}><Plus className="size-5" />Add staff</Button>} />
      <Table head={["Name", "Role", "Mobile", "Email", "Shift", "Status", ""]}>
        {staff.map((s, i) => (
          <tr key={s.id}>
            <Td><span className="flex items-center gap-3 font-semibold"><Avatar name={s.name} hue={(i * 61) % 360} size={36} />{s.name}</span></Td>
            <Td><Badge tone="teal">{s.role}</Badge></Td><Td className="whitespace-nowrap">{s.phone}</Td><Td className="text-muted">{s.email}</Td><Td>{s.shift}</Td>
            <Td><StatusBadge status={s.active ? "Active" : "Inactive"} /></Td>
            <Td><div className="flex justify-end gap-1">
              <button aria-label={`Edit ${s.name}`} onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-soft"><Pencil className="size-5" /></button>
              <button aria-label={`Remove ${s.name}`} onClick={() => setDel(s.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-5" /></button>
            </div></Td>
          </tr>
        ))}
      </Table>
      <Modal open={open} onClose={() => setOpen(false)} title="Staff member"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setOpen(false); toast("Staff saved"); }}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" className="sm:col-span-2"><Input /></Field>
          <Field label="Role" hint="Decides which menus they see"><Select options={ROLES} /></Field>
          <Field label="Shift"><Select options={["Day", "Evening", "Night"]} /></Field>
          <Field label="Mobile"><Input inputMode="tel" /></Field>
          <Field label="Email"><Input type="email" /></Field>
        </div>
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Deactivate staff member?" confirmLabel="Yes, deactivate"
        message="They will not be able to log in. Their past records stay in the system."
        onConfirm={() => { setStaff(staff.map((s) => (s.id === del ? { ...s, active: false } : s))); toast("Staff member deactivated"); }} />
    </div>
  );
}
