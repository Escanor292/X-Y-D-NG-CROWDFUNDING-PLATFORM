import { prisma } from "@/lib/prisma";
import { formatVND } from "@/lib/utils";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { MapPin, Calendar, HeartHandshake, Rocket, Award, TrendingUp, Settings, ShieldCheck, Eye, EyeOff, Palette } from "lucide-react";
import { auth } from "@/lib/auth";
import UserIdDisplay from "@/components/profile/UserIdDisplay";
import SocialLinks from "@/components/profile/SocialLinks";
import { SocialLink } from "@/types/social";
import { StartChatButton } from "@/components/chat/StartChatButton";
import ReportButton from "@/components/report/ReportButton";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import { UserFollowButton } from "@/components/profile/UserFollowButton";
import { ProfileNoteBubble } from "@/components/profile/ProfileNoteBubble";
import { ShareProfileThemeButton } from "@/components/profile/ShareProfileThemeButton";
import { getUserFollowStats } from "@/lib/user-follows";
import { getActiveSelfNote } from "@/services/db/chat.service";
import { userHasPermission } from "@/lib/permissions";
import { canExposePrivacyField } from "@/lib/profile-settings";
import { getPublicProfileCustomization, isLayoutSectionVisible, normalizeProfileCustomization, profileAudience, resolveProfileLayout } from "@/lib/profile-customization";
import SupportTiersPanel from "@/components/profile/SupportTiersPanel";
import { normalizeBenefits } from "@/lib/membership-benefits";
import { hasMembershipRights, effectiveMembershipState } from "@/lib/membership-state";
import { backfillMissingSnapshots } from "@/lib/membership-versions";
import CredentialsSection from "@/components/profile/CredentialsSection";

interface ProfilePageProps {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
  const { userId } = await params;
  const { preview } = await searchParams;
  const cookieStore = await cookies();
  const locale = cookieStore.get("tute-locale")?.value === "en" ? "en" : "vi";
  const dateLocale = locale === "en" ? "en-US" : "vi-VN";
  const session = await auth();
  const currentUserId = (session?.user as any)?.id;
  const isOwnProfile = currentUserId === userId;
  const showAsPublic = isOwnProfile && preview === "public";

  const user = await prisma.users.findUnique({
    where: { id: userId },
    include: {
      campaigns: {
        where: { status: { in: ["ACTIVE", "SUCCESS"] } },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { pledges: true } }
        }
      },
      pledges: {
        where: { status: "SUCCESS" },
        include: {
          campaigns: {
            select: {
              id: true,
              title: true,
              slug: true,
              category: true,
              type: true,
              imageUrl: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        take: 10
      },
      blog_posts: {
        where: {
          deletedAt: null,
          ...(isOwnProfile && !showAsPublic
            ? {}
            : {
              status: 'PUBLISHED',
              visibility: { in: ['PUBLIC', 'MEMBERS'] },
            })
        },
        orderBy: isOwnProfile && !showAsPublic
          ? { updatedAt: 'desc' }
          : { publishedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          slug: true,
          title: true,
          coverImage: true,
          status: true,
          visibility: true,
          publishedAt: true,
          createdAt: true,
          updatedAt: true,
          viewCount: true,
          likeCount: true,
          commentCount: true,
        }
      },
      projects: {
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          coverImage: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { project_reward_links: true } },
          rewards: {
            where: { isActive: true },
            select: {
              id: true,
              title: true,
              description: true,
              minAmount: true,
              maxAmount: true,
              campaignId: true,
              stock: true,
              maxQuantity: true,
              deliveryDate: true,
              isPreorder: true,
              isActive: true,
              productImages: true,
              productVideo: true,
              createdAt: true,
              product_reviews: { select: { rating: true } },
              _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
            },
            orderBy: { createdAt: 'asc' },
          },
          project_blog_links: { select: { blogPostId: true } },
          campaigns: {
            where: { status: { in: ["ACTIVE", "SUCCESS"] } },
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              type: true,
              imageUrl: true,
              createdAt: true,
              rewards: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  minAmount: true,
                  maxAmount: true,
                  stock: true,
                  maxQuantity: true,
                  deliveryDate: true,
                  isPreorder: true,
                  isActive: true,
                  productImages: true,
                  productVideo: true,
                  createdAt: true,
                  product_reviews: { select: { rating: true } },
                  _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
                },
                orderBy: { createdAt: 'asc' },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
      profile_customization: {
        select: { draftConfig: true, publishedConfig: true, publishedAt: true },
      },
      _count: {
        select: {
          campaigns: true,
          pledges: true
        }
      }
    }
  });

  if (!user) {
    notFound();
  }

  const publicAddresses = await prisma.user_addresses.findMany({
    where: { userId, isPublic: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, line: true },
  });

  await backfillMissingSnapshots(userId);

  const [supportTiers, activeMembers, verifiedCredentials, myMembership] = await Promise.all([
    prisma.support_tiers.findMany({
      where: { creatorId: userId, isActive: true },
      orderBy: [{ interval: "asc" }, { amount: "asc" }],
      select: { id: true, title: true, description: true, amount: true, interval: true, customPerks: true },
    }),
    prisma.memberships.findMany({
      where: { creatorId: userId, status: { in: ["ACTIVE", "GRACE", "PAST_DUE"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        isAnonymous: true,
        status: true,
        currentPeriodEnd: true,
        holdUntil: true,
        graceUntil: true,
        supporter: { select: { name: true, displayName: true } },
        support_tiers: { select: { title: true, amount: true } },
        tier_versions: { select: { resolvedBenefits: true, amount: true, customPerks: true } },
      },
    }),
    prisma.credentials.findMany({
      where: { userId, status: "VERIFIED" },
      orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
      select: { id: true, subjectType: true, kind: true, title: true, issuer: true, issuedAt: true, credentialCode: true, fileUrl: true },
    }),
    currentUserId && currentUserId !== userId
      ? prisma.memberships.findUnique({
        where: { supporterId_creatorId: { supporterId: currentUserId, creatorId: userId } },
        select: {
          status: true,
          tierId: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
          graceUntil: true,
          holdUntil: true,
          canceledAt: true,
          pendingKind: true,
          pendingTierId: true,
          support_tiers: { select: { title: true, amount: true } },
          tier_versions: { select: { resolvedBenefits: true, customPerks: true, amount: true } },
          pending_tier: { select: { title: true } },
        },
      })
      : Promise.resolve(null),
  ]);

  const visibleMembers = activeMembers.filter((member) => hasMembershipRights(member));
  const memberCount = visibleMembers.length;
  const memberCards = visibleMembers
    .filter((member) => normalizeBenefits(member.tier_versions?.resolvedBenefits).includes("BADGE"))
    .map((member) => ({
      id: member.id,
      name: member.isAnonymous ? "Anonymous" : (member.supporter.displayName || member.supporter.name),
      tierTitle: member.support_tiers.title,
      priority: normalizeBenefits(member.tier_versions?.resolvedBenefits).includes("PRIORITY"),
    }))
    .sort((a, b) => Number(b.priority) - Number(a.priority))
    .slice(0, 8);
  const thanks = visibleMembers
    .filter((member) => normalizeBenefits(member.tier_versions?.resolvedBenefits).includes("CREDIT"))
    .map((member) => ({
      id: member.id,
      name: member.isAnonymous ? "Anonymous" : (member.supporter.displayName || member.supporter.name),
    }))
    .slice(0, 24);
  const myBenefits = myMembership && hasMembershipRights(myMembership)
    ? normalizeBenefits(myMembership.tier_versions?.resolvedBenefits)
    : [];
  const myState = myMembership ? effectiveMembershipState(myMembership) : null;
  const panelMembership = myMembership && (myState === "ACTIVE" || myState === "GRACE" || myState === "PENDING_PAYMENT")
    ? {
      status: myState,
      tierId: myMembership.tierId,
      currentPeriodStart: myMembership.currentPeriodStart?.toISOString() || null,
      currentPeriodEnd: myMembership.currentPeriodEnd?.toISOString() || null,
      graceUntil: myMembership.graceUntil?.toISOString() || null,
      holdUntil: myMembership.holdUntil?.toISOString() || null,
      canceling: Boolean(myMembership.canceledAt),
      fanCard: myBenefits.includes("FANCARD"),
      tierTitle: myMembership.support_tiers?.title || null,
      versionAmount: Number(myMembership.tier_versions?.amount ?? myMembership.support_tiers?.amount ?? 0),
      pendingKind: myMembership.pendingKind,
      pendingTierId: myMembership.pendingTierId,
      pendingTierTitle: myMembership.pending_tier?.title || null,
    }
    : null;
  const profileIsPublic = !isOwnProfile || showAsPublic;
  const storedProfileConfig = normalizeProfileCustomization(
    profileIsPublic ? user.profile_customization?.publishedConfig : user.profile_customization?.draftConfig
  );
  const profileConfig = resolveProfileLayout(
    profileIsPublic ? getPublicProfileCustomization(storedProfileConfig, userId) : storedProfileConfig
  );
  const audience = profileAudience(isOwnProfile, showAsPublic);
  const showLocation = canExposePrivacyField(user.role, user.privacySettings, 'location', !profileIsPublic);
  const showBio = canExposePrivacyField(user.role, user.privacySettings, 'bio', !profileIsPublic);
  const showWebsite = canExposePrivacyField(user.role, user.privacySettings, 'website', !profileIsPublic);
  const showSocialLinks = canExposePrivacyField(user.role, user.privacySettings, 'socialLinks', !profileIsPublic);
  const showEmail = canExposePrivacyField(user.role, user.privacySettings, 'email', !profileIsPublic);
  const showPhone = canExposePrivacyField(user.role, user.privacySettings, 'phone', !profileIsPublic);

  const serializedCampaigns = user.campaigns.map(campaign => ({
    ...campaign,
    goalAmount: Number(campaign.goalAmount),
    currentAmount: Number(campaign.currentAmount),
    feeRate: Number(campaign.feeRate),
    creatorId: userId,
    creatorName: user.displayName || user.name || "Creator",
    creatorAvatar: user.image || null,
    creatorIsPro: user.role === "CREATOR" || !!(user as any).isPro,
    totalBackers: campaign._count?.pledges ?? 0,
  }));

  const serializedPledges = user.pledges.map(pledge => ({
    ...pledge,
    amount: Number(pledge.amount),
  }));

  const serializedProjects = (user.projects || []).map(project => ({
    ...project,
    campaigns: project.campaigns.map(campaign => ({
      ...campaign,
      rewards: campaign.rewards.map(reward => ({
        ...reward,
        minAmount: Number(reward.minAmount),
        maxAmount: reward.maxAmount !== null ? Number(reward.maxAmount) : null,
      })),
    })),
    rewards: ((project as any).rewards as any[])
      .filter((reward: any) => !reward.campaignId)
      .map((reward: any) => ({
        ...reward,
        minAmount: Number(reward.minAmount),
        maxAmount: reward.maxAmount !== null ? Number(reward.maxAmount) : null,
      })),
  }));

  const totalRaised = user.campaigns.reduce((sum, c) => sum + Number(c.currentAmount), 0);
  const totalBackers = user.campaigns.reduce((sum, c) => sum + c._count.pledges, 0);
  const totalSupported = user.pledges.reduce((sum, p) => sum + Number(p.amount), 0);
  const successfulCampaigns = user.campaigns.filter(c => c.status === "SUCCESS").length;

  const isCreator = user.role === "CREATOR";
  const isBacker = user._count.pledges > 0;
  const followStats = await getUserFollowStats(userId, currentUserId);
  const profileNote = await getActiveSelfNote(userId);
  const badgeCount = await prisma.user_badges.count({
    where: {
      user_id: userId,
      is_visible: true,
      revoked_at: null,
      OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }],
      badges: { is_active: true, deleted_at: null },
    },
  });
  const canEditProfile = isOwnProfile && (await userHasPermission(session?.user as any, "profile.edit"));
  const canCustomizeProfile = isOwnProfile && (await userHasPermission(session?.user as any, "profile.customize"));

  return (
    <div className="min-h-screen px-4 py-6 md:px-6 md:py-24" style={{ backgroundColor: "var(--profile-background)", fontFamily: "var(--profile-font)" }}>
      <div className="mx-auto max-w-6xl space-y-6 md:space-y-8">
        <div className="overflow-hidden border border-[color:var(--profile-primary)]/10 bg-[var(--profile-surface)] shadow-sm" style={{ borderRadius: "var(--profile-shell-radius)" }}>
          <div className="relative h-36 md:h-64" style={{ background: "var(--profile-gradient)" }}>
            {user.coverImage ? (
              <img src={user.coverImage} alt="Cover" className="w-full h-full object-cover" />
            ) : (
              <div className="absolute inset-0" style={{ background: "var(--profile-gradient)" }} />
            )}
          </div>

          <div className="relative px-4 pb-6 pt-4 md:px-8 md:pb-8 md:pt-20">
            <div className="absolute -top-10 left-4 md:-top-16 md:left-8">
              <div className="relative">
                <ProfileNoteBubble
                  userId={userId}
                  userName={user.name || "You"}
                  initialNote={profileNote}
                  canEdit={isOwnProfile && !showAsPublic}
                />
                <div className="flex h-20 w-20 shrink-0 aspect-square items-center justify-center overflow-hidden rounded-full border-4 text-3xl font-black text-white shadow-xl md:h-32 md:w-32 md:text-4xl" style={{ borderColor: "var(--profile-surface)", background: "var(--profile-gradient)", color: "var(--profile-contrast)" }}>
                  {user.image ? (
                    <img src={user.image} alt={user.name || "User"} className="w-full h-full object-cover" />
                  ) : (
                    user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "?"
                  )}
                </div>
              </div>
            </div>

            {isOwnProfile && !showAsPublic && (
              <div className="mb-4 mt-12 flex flex-wrap gap-2 md:absolute md:right-8 md:top-6 md:mb-0 md:mt-0">
                {canCustomizeProfile && (
                  <ShareProfileThemeButton defaultTitle={user.name ? `${user.name}'s theme` : "My interface"} />
                )}
                {canCustomizeProfile && (
                  <Link href={`/profile/${userId}/customize`} className="inline-flex items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-2 text-xs font-bold text-gray-900 transition hover:bg-gray-200 sm:px-4 sm:text-sm">
                    <Palette size={16} /> Theme
                  </Link>
                )}
                {canEditProfile && (
                  <Link href={`/profile/${userId}/edit`} className="inline-flex items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-2 text-xs font-bold text-gray-900 transition hover:bg-gray-200 sm:px-4 sm:text-sm">
                    <Settings size={16} /> Edit
                  </Link>
                )}
                {user.role === "ADMIN" && (
                  <Link href="/dashboard/admin" className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700 sm:px-4 sm:text-sm">
                    <ShieldCheck size={16} /> Admin
                  </Link>
                )}
                {user.role === "CREATOR" && (
                  <Link href="/dashboard/creator" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:px-4 sm:text-sm" style={{ background: "var(--profile-primary)", color: "var(--profile-contrast)" }}>
                    <Rocket size={16} /> Manage campaigns
                  </Link>
                )}
                {(user.role === "BACKER" || user.role === "CREATOR_PENDING") && (
                  <Link href="/upgrade" className="inline-flex items-center gap-1.5 rounded-xl bg-pgreen px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 sm:px-4 sm:text-sm">
                    <Rocket size={16} /> {user.role === "CREATOR_PENDING" ? "Creator profile" : "Upgrade to Creator"}
                  </Link>
                )}
              </div>
            )}

            {isOwnProfile && showAsPublic && (
              <div className="mb-4 mt-12 md:absolute md:right-8 md:top-20 md:mb-0 md:mt-0">
                <Link href={`/profile/${userId}`} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-lg transition" style={{ background: "var(--profile-primary)", color: "var(--profile-contrast)" }} title="Return to owner mode">
                  <EyeOff size={16} /> Guest view
                </Link>
              </div>
            )}

            {(!isOwnProfile || showAsPublic) && (
              <div className="mb-4 mt-12 flex flex-wrap items-center gap-2 md:absolute md:right-8 md:top-6 md:mb-0 md:mt-0">
                {!isOwnProfile && (
                  <UserFollowButton
                    userId={userId}
                    initialIsFollowing={followStats.isFollowing}
                    initialFollowersCount={followStats.followersCount}
                  />
                )}
                {currentUserId && (
                  <StartChatButton
                    campaignOwnerId={userId}
                    campaignOwnerName={user.name || "User"}
                    variant="none"
                    label="Message"
                    className="rounded-xl border border-[color:var(--profile-text)]/20 bg-[var(--profile-surface)] text-sm font-bold text-[var(--profile-text)] hover:opacity-80"
                  />
                )}
              </div>
            )}

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="break-words text-xl font-black md:text-3xl" style={{ color: "var(--profile-text)" }}>{user.name || "Anonymous user"}</h1>
                {user.status === "PRO" && (
                  <div className="px-3 py-1 bg-purple-100 text-purple-600 rounded-full text-xs font-black uppercase flex items-center gap-1">
                    <Award size={12} /> Pro
                  </div>
                )}
                {user.role === "ADMIN" && (
                  <div className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-xs font-black uppercase">Admin</div>
                )}
                {!isOwnProfile && (
                  <ReportButton
                    targetType="PROFILE"
                    targetId={user.id}
                    targetTitle={user.name || "Profile"}
                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-bold text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  />
                )}
              </div>

              {isLayoutSectionVisible(profileConfig, "about", audience) && (
                <>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--profile-muted)]">
                    <div className="flex items-center gap-1">
                      <Calendar size={16} />
                      Joined {new Date(user.createdAt).toLocaleDateString(dateLocale, { month: "long", year: "numeric" })}
                    </div>
                    {user.location && showLocation && (
                      <div className="flex items-center gap-1">
                        <MapPin size={16} /> {user.location}
                      </div>
                    )}
                    {publicAddresses.map((address) => (
                      <div key={address.id} className="flex items-center gap-1">
                        <MapPin size={16} /> {address.line}
                      </div>
                    ))}
                    <div>
                      {followStats.followersCount} followers · {followStats.followingCount} following
                    </div>
                  </div>
                  <div><UserIdDisplay userId={user.id} /></div>
                  {user.bio && showBio && (<p className="max-w-3xl leading-relaxed" style={{ color: "var(--profile-muted)" }}>{user.bio}</p>)}
                  {user.socialLinks && showSocialLinks && Array.isArray(user.socialLinks) && (user.socialLinks as SocialLink[]).length > 0 && (
                    <div className="pt-2"><SocialLinks links={user.socialLinks as SocialLink[]} size="md" /></div>
                  )}
                  {(showEmail || showPhone || (showWebsite && user.website)) && (
                    <div className="flex flex-wrap gap-3 pt-2 text-sm" style={{ color: "var(--profile-muted)" }}>
                      {showEmail && user.email && <span className="rounded-full bg-gray-50 px-3 py-1">Email: {user.email}</span>}
                      {showPhone && user.phone && <span className="rounded-full bg-gray-50 px-3 py-1">Phone: {user.phone}</span>}
                      {showWebsite && user.website && <a href={user.website} target="_blank" rel="noreferrer" className="rounded-full bg-gray-50 px-3 py-1 text-pgreen hover:underline">Website</a>}
                    </div>
                  )}
                </>
              )}

              {isLayoutSectionVisible(profileConfig, "analytics", audience) && (
                <div className="flex flex-wrap gap-8 pt-4">
                  {isCreator && (
                    <>
                      <div>
                        <div className="text-2xl font-black" style={{ color: "var(--profile-text)" }}>{user._count.campaigns}</div>
                        <div className="text-xs font-bold uppercase" style={{ color: "var(--profile-muted)" }}>Project</div>
                      </div>
                      <div>
                        <div className="text-2xl font-black" style={{ color: "var(--profile-primary)" }}>{formatVND(totalRaised)}</div>
                        <div className="text-xs font-bold uppercase" style={{ color: "var(--profile-muted)" }}>Raised</div>
                      </div>
                      <div>
                        <div className="text-2xl font-black" style={{ color: "var(--profile-secondary)" }}>{totalBackers}</div>
                        <div className="text-xs font-bold uppercase" style={{ color: "var(--profile-muted)" }}>Supporter</div>
                      </div>
                    </>
                  )}
                  {isBacker && (
                    <>
                      <div>
                        <div className="text-2xl font-black" style={{ color: "var(--profile-primary)" }}>{user._count.pledges}</div>
                        <div className="text-xs font-bold uppercase" style={{ color: "var(--profile-muted)" }}>Supported</div>
                      </div>
                      <div>
                        <div className="text-2xl font-black" style={{ color: "var(--profile-secondary)" }}>{formatVND(totalSupported)}</div>
                        <div className="text-xs font-bold uppercase" style={{ color: "var(--profile-muted)" }}>Total contributions</div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <SupportTiersPanel
          creatorId={userId}
          creatorName={user.displayName || user.name || "creator"}
          tiers={supportTiers.map((tier) => ({ ...tier, amount: Number(tier.amount) }))}
          members={memberCards}
          thanks={thanks}
          memberCount={memberCount}
          isLoggedIn={Boolean(currentUserId)}
          isOwnProfile={isOwnProfile && !showAsPublic}
          canManage={user.role === "CREATOR" || user.role === "ADMIN" || user.isAdmin}
          membership={panelMembership}
        />
        <CredentialsSection items={verifiedCredentials} isOwnProfile={isOwnProfile && !showAsPublic} />

        <ProfileTabs
          userId={userId}
          isOwnProfile={isOwnProfile}
          showAsPublic={showAsPublic}
          campaigns={serializedCampaigns}
          blogPosts={user.blog_posts}
          pledges={serializedPledges}
          projects={serializedProjects}
          isCreator={isCreator}
          isBacker={isBacker}
          profileConfig={profileConfig}
          badgeCount={badgeCount}
          creatorLocation={user.location || null}
        />

        {isLayoutSectionVisible(profileConfig, "analytics", audience) && (profileConfig.analytics.showSupportStats || profileConfig.analytics.showProgressStats) && (
          <section className="grid gap-4 sm:grid-cols-2">
            {profileConfig.analytics.showProgressStats && isCreator && (
              <div className="border border-[color:var(--profile-primary)]/10 bg-[var(--profile-surface)] p-6 shadow-sm" style={{ borderRadius: "var(--profile-card-radius)" }}>
                <div className="text-xs font-black uppercase tracking-[0.2em] text-[var(--profile-muted)]">Total raised</div>
                <div className="mt-2 text-3xl font-black text-[var(--profile-primary)]">{formatVND(totalRaised)}</div>
                <div className="mt-1 text-sm text-[var(--profile-muted)]">{successfulCampaigns} successful campaigns</div>
              </div>
            )}
            {profileConfig.analytics.showSupportStats && isBacker && (
              <div className="border border-[color:var(--profile-primary)]/10 bg-[var(--profile-surface)] p-6 shadow-sm" style={{ borderRadius: "var(--profile-card-radius)" }}>
                <div className="text-xs font-black uppercase tracking-[0.2em] text-[var(--profile-muted)]">Support activity</div>
                <div className="mt-2 text-3xl font-black text-[var(--profile-secondary)]">{formatVND(totalSupported)}</div>
                <div className="mt-1 text-sm text-[var(--profile-muted)]">{user._count.pledges} contributions</div>
              </div>
            )}
          </section>
        )}

        {isLayoutSectionVisible(profileConfig, "achievements", audience) && (isCreator || isBacker) && (
          <div className="border border-[color:var(--profile-primary)]/10 bg-[var(--profile-surface)] p-6 shadow-sm" style={{ borderRadius: "var(--profile-card-radius)" }}>
            <h3 className="mb-4 text-lg font-black" style={{ color: "var(--profile-text)" }}>Achievements</h3>
            <div className="space-y-3">
              {isCreator && successfulCampaigns > 0 && (
                <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: "color-mix(in srgb, var(--profile-primary) 12%, var(--profile-surface))" }}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: "var(--profile-primary)", color: "var(--profile-contrast)" }}>
                    <Award size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ color: "var(--profile-text)" }}>{successfulCampaigns} successful projects</div>
                    <div className="text-xs" style={{ color: "var(--profile-muted)" }}>Outstanding creator</div>
                  </div>
                </div>
              )}
              {isBacker && user._count.pledges >= 5 && (
                <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: "color-mix(in srgb, var(--profile-secondary) 14%, var(--profile-surface))" }}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: "var(--profile-secondary)", color: "var(--profile-contrast)" }}>
                    <HeartHandshake size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ color: "var(--profile-text)" }}>Active supporter</div>
                    <div className="text-xs" style={{ color: "var(--profile-muted)" }}>{user._count.pledges} contributions</div>
                  </div>
                </div>
              )}
              {totalRaised >= 10000000 && (
                <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: "color-mix(in srgb, var(--profile-primary) 12%, var(--profile-surface))" }}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: "var(--profile-primary)", color: "var(--profile-contrast)" }}>
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ color: "var(--profile-text)" }}>Raised 10M+</div>
                    <div className="text-xs" style={{ color: "var(--profile-muted)" }}>Milestone reached</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
