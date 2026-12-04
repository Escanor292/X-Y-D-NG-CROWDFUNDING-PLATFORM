"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Shield } from "lucide-react";

interface MemberAccessEditorProps {
  projectId: string;
  memberAccess: string;
  memberMinAmount: number | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function MemberAccessEditor({
  projectId,
  memberAccess,
  memberMinAmount,
  open,
  onOpenChange,
  onSuccess,
}: MemberAccessEditorProps) {
  const router = useRouter();
  const [access, setAccess] = useState(memberAccess === "MEMBERS" ? "MEMBERS" : "PUBLIC");
  const [minimum, setMinimum] = useState(memberMinAmount ? String(memberMinAmount) : "");
  const [loading, setLoading] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/member-access`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberAccess: access,
          memberMinAmount: minimum.trim() ? Number(minimum) : null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save project access");
      }
      toast.success("Project view permissions saved.");
      router.refresh();
      if (onSuccess) onSuccess();
      if (onOpenChange) onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Something went wrong while saving");
    } finally {
      setLoading(false);
    }
  }

  const formContent = (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-3">
        <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-gray-200 hover:border-pgreen/40 hover:bg-pgreen/5 transition cursor-pointer">
          <input
            type="radio"
            name="memberAccess"
            className="w-4 h-4 text-pgreen focus:ring-pgreen"
            checked={access === "PUBLIC"}
            onChange={() => setAccess("PUBLIC")}
          />
          <div>
            <div className="text-sm font-bold text-dblue">Public</div>
            <div className="text-xs text-gray-500">Anyone can view this project page</div>
          </div>
        </label>

        <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-gray-200 hover:border-pgreen/40 hover:bg-pgreen/5 transition cursor-pointer">
          <input
            type="radio"
            name="memberAccess"
            className="w-4 h-4 text-pgreen focus:ring-pgreen"
            checked={access === "MEMBERS"}
            onChange={() => setAccess("MEMBERS")}
          />
          <div>
            <div className="text-sm font-bold text-dblue">Members only</div>
            <div className="text-xs text-gray-500">Only members with a valid plan can view this project</div>
          </div>
        </label>
      </div>

      {access === "MEMBERS" && (
        <div className="pt-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1">
            Minimum plan price (₫)
          </label>
          <input
            value={minimum}
            onChange={(event) => setMinimum(event.target.value)}
            inputMode="numeric"
            placeholder="Example: 50000 (leave blank if there is no minimum)"
            className="h-11 w-full rounded-2xl border border-gray-200 px-4 text-sm focus:outline-none focus:border-pgreen"
          />
        </div>
      )}

      <div className="pt-3 flex justify-end gap-2">
        {onOpenChange && (
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-11 rounded-2xl border border-gray-200 px-5 text-sm font-bold text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="h-11 rounded-2xl gradient-green px-6 text-sm font-bold text-white shadow-md hover:shadow-lg transition disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );

  if (open !== undefined) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader className="mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-pgreen/10 text-pgreen flex items-center justify-center">
                <Shield size={18} />
              </div>
              <DialogTitle className="text-xl font-bold text-dblue">
                Who can view the project
              </DialogTitle>
            </div>
          </DialogHeader>
          {formContent}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="mx-auto mb-10 max-w-3xl rounded-3xl bg-white p-6 shadow-sm border border-gray-100">
      <h2 className="font-display text-2xl font-bold text-dblue mb-4">Who can view the project</h2>
      {formContent}
    </div>
  );
}

