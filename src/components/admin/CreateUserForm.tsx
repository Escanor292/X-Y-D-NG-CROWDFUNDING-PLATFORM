"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

const ROLES = [
  { value: "BACKER", label: "Backer" },
  { value: "CREATOR", label: "Creator" },
  { value: "CREATOR_PRO", label: "Creator Pro" },
  { value: "ADMIN", label: "Admin" },
];

export default function CreateUserForm({ initialOpen = false }: { initialOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("BACKER");
  const [isOrganization, setIsOrganization] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, isOrganization }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create");
      toast.success(`Created ${data.user.email}`);
      setName("");
      setEmail("");
      setPassword("");
      setRole("BACKER");
      setIsOrganization(false);
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create");
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-12 items-center gap-2 rounded-2xl bg-gray-900 px-5 text-sm font-bold text-white"
      >
        <UserPlus size={16} />
        Add user
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4 text-lg font-black text-gray-900">New account</div>
      <div className="grid gap-3 md:grid-cols-2">
        <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name" className="rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none" />
        <input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" placeholder="Email" className="rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} required type="password" autoComplete="new-password" minLength={6} placeholder="Temporary password" className="rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none">
          {ROLES.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-gray-600">
        <input type="checkbox" checked={isOrganization} onChange={(e) => setIsOrganization(e.target.checked)} />
        Organization account
      </label>
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-gray-900 px-5 text-sm font-bold text-white disabled:opacity-60">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
          Create account
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-2xl border border-gray-200 px-4 text-sm font-bold text-gray-600">
          Cancel
        </button>
      </div>
    </form>
  );
}
