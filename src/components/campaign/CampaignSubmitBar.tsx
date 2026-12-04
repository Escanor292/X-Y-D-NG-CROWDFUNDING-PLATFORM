'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { canSubmitCampaign, canWithdrawCampaign } from '@/lib/moderation/policy';

export default function CampaignSubmitBar({
  slug,
  status,
  rejectionReason,
  successPledgeCount = 0,
}: {
  slug: string;
  status: string;
  rejectionReason?: string | null;
  successPledgeCount?: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const canSubmit = canSubmitCampaign(status, successPledgeCount);
  const canWithdraw = canWithdrawCampaign(status);

  const run = async (path: 'submit' | 'withdraw', success: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${slug}/${path}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not complete');
      toast.success(success);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (!canSubmit && !canWithdraw && !rejectionReason) return null;

  return (
    <div className="space-y-2">
      {status === 'PENDING_REVIEW' && (
        <p className="text-xs font-medium text-amber-700">Waiting for admin review (24-hour SLA).</p>
      )}
      {rejectionReason && status === 'CANCELED' && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Rejection reason: {rejectionReason}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {canSubmit && (
          <button
            type="button"
            disabled={loading}
            onClick={() => run('submit', status === 'CANCELED' ? 'Resubmitted for review' : 'Submitted for review')}
            className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {status === 'CANCELED' ? 'Resubmit for review' : 'Submit for review'}
          </button>
        )}
        {canWithdraw && (
          <button
            type="button"
            disabled={loading}
            onClick={() => run('withdraw', 'Moved back to draft')}
            className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50"
          >
            Withdraw to draft
          </button>
        )}
      </div>
    </div>
  );
}
