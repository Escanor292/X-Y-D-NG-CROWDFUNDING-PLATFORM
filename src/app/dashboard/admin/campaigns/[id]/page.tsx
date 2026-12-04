import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import RichTextRenderer from '@/components/shared/RichTextRenderer';
import { getCampaignReviewFields } from '@/lib/moderation/campaign-review';
import { asStringList } from '@/lib/campaign-helpers';
import AdminCampaignReviewPanel from '@/components/admin/AdminCampaignReviewPanel';
import { formatVND } from '@/lib/utils';
import { categoryLabel } from '@/types/taxonomy';

export default async function AdminCampaignPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user || ((session.user as any).role !== 'ADMIN' && !(session.user as any).isAdmin)) {
    redirect('/');
  }

  const { id } = await params;
  const campaign = await prisma.campaigns.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: {
      users: { select: { id: true, name: true, email: true, avatar: true } },
      projects: { select: { id: true, title: true, slug: true } },
      _count: { select: { pledges: { where: { status: 'SUCCESS' } } } },
    },
  });
  if (!campaign) notFound();

  const review = (await getCampaignReviewFields([campaign.id]))[campaign.id];
  const images = asStringList(campaign.images);
  const cover = images[0] || campaign.imageUrl;

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="rounded-2xl bg-white p-6 shadow-sm">
          <Link href="/dashboard/admin/campaigns?status=PENDING_REVIEW" className="text-sm font-semibold text-pgreen">
            ← Campaign queue
          </Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-gray-400">{categoryLabel(campaign.category)}</p>
          <h1 className="mt-1 text-3xl font-black text-gray-900">{campaign.title}</h1>
          <p className="mt-2 text-sm text-gray-500">
            {campaign.users?.name || 'Anonymous'} · {campaign.users?.email} · {campaign.campaignCode}
          </p>
          <p className="mt-4 text-gray-600">{campaign.description}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-gray-400">Goal</div>
              <div className="font-black">{formatVND(Number(campaign.goalAmount))}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-gray-400">Raised</div>
              <div className="font-black">{formatVND(Number(campaign.currentAmount))}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-gray-400">Model</div>
              <div className="font-black">{campaign.fundingModel === "KEEP_IT_ALL" ? "Keep-It-All" : "All-or-Nothing"}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-gray-400">Featured by the system</div>
              <div className="font-black">{campaign.isFeatured ? "Yes" : "No"}</div>
            </div>
          </div>
          {cover && <img src={cover} alt={campaign.title} className="mt-6 w-full rounded-2xl object-cover" />}
          <div className="prose mt-8 max-w-none">
            {campaign.longDescription ? (
              <RichTextRenderer content={campaign.longDescription} />
            ) : (
              <p className="text-gray-400">No detailed content yet.</p>
            )}
          </div>
        </article>
        <AdminCampaignReviewPanel
          campaignId={campaign.id}
          slug={campaign.slug}
          title={campaign.title}
          status={campaign.status}
          rejectionReason={review?.rejectionReason || ''}
          reviewerNote={review?.reviewerNote || ''}
          moderationAction={review?.moderationAction || null}
          successPledgeCount={campaign._count.pledges}
          isFeatured={campaign.isFeatured}
          fundingModel={campaign.fundingModel}
        />
      </div>
    </div>
  );
}
