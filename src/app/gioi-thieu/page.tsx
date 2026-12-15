import Link from "next/link";
import { HeartHandshake, Eye, ShieldCheck, Users, Sparkles, HandHeart, ArrowRight, CheckCircle2 } from "lucide-react";
import { buildSocialMetadata } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: "About",
    description: `${brandName} connects people with an idea, a project, or a need for support to a community ready to walk with them.`,
    path: "/gioi-thieu",
    brandName,
  });
}

export default async function GioiThieuPage() {
  const { brandName } = await getBrandConfig();
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="page-canvas relative overflow-hidden px-6 py-12 md:py-16">
        {/* Background decorative elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[5%] top-10 h-80 w-80 rounded-full bg-gradient-to-br from-pgreen/20 via-pgreen/8 to-transparent blur-3xl opacity-70" />
          <div className="absolute right-[8%] top-32 h-80 w-80 rounded-full bg-gradient-to-tl from-tblue/15 via-transparent to-transparent blur-3xl opacity-60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="text-center">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full bg-white/55 px-5 py-2.5 text-xs font-bold text-pgreen shadow-lg backdrop-blur-md border border-white/70">
              About {brandName}
            </div>
            <h1 className="font-display mb-5 font-black text-4xl text-dblue md:text-5xl lg:text-6xl">
              Where kindness can <span className="bg-gradient-to-r from-pgreen via-fgreen to-tblue bg-clip-text text-transparent">sow a seed</span> and spread
            </h1>
            <p className="mx-auto mb-10 max-w-3xl text-lg text-gray-600 leading-relaxed">
              {brandName} connects people who have an idea, a project, or a need for support with a community ready to walk with them through trust and transparency.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/projects"
                className="rounded-3xl bg-gradient-to-r from-pgreen to-fgreen px-8 py-4 font-bold text-white transition-all hover:shadow-lg hover:shadow-green-200"
              >
                Explore campaigns
              </Link>
              <Link
                href="/campaigns/create"
                className="rounded-3xl border-2 border-pgreen/20 bg-white px-8 py-4 font-bold text-dblue transition-all hover:border-pgreen/40 hover:text-pgreen"
              >
                Start fundraising
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What is Tử Tế Fund? */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-2">
            <div className="flex flex-col justify-center">
              <h2 className="font-display mb-6 font-bold text-3xl text-dblue md:text-4xl">
                What is {brandName}?
              </h2>
              <p className="mb-6 text-lg text-gray-600 leading-relaxed">
                {brandName} is a community crowdfunding platform that helps individuals, groups, and organizations share a story, launch a campaign, receive support, and post transparent progress updates.
              </p>
              <p className="text-gray-600 leading-relaxed">
                We believe every story of kindness deserves to be heard, trusted, and turned into real action by the community.
              </p>
            </div>
            <div className="glass rounded-3xl p-8 shadow-soft">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pgreen/10">
                    <Sparkles className="h-6 w-6 text-pgreen" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-semibold text-dblue">Create campaign</h3>
                    <p className="text-sm text-gray-600">Share your idea and goals with the community</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pgreen/10">
                    <HeartHandshake className="h-6 w-6 text-pgreen" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-semibold text-dblue">Receive support</h3>
                    <p className="text-sm text-gray-600">Connect with people ready to walk with you</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tblue/10">
                    <Eye className="h-6 w-6 text-tblue" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-semibold text-dblue">Transparency update</h3>
                    <p className="text-sm text-gray-600">Track progress and clear reports on how funds are used</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission and vision */}
      <section className="px-6 py-20 bg-cream">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="font-display mb-4 font-bold text-3xl text-dblue md:text-4xl">
              Mission & vision
            </h2>
            <p className="mx-auto max-w-2xl text-gray-600">
              We are building a community where trust comes from transparency and responsibility
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="glass rounded-3xl p-8 shadow-soft">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-pgreen/10">
                <HandHeart className="h-8 w-8 text-pgreen" />
              </div>
              <h3 className="font-display mb-4 font-bold text-2xl text-dblue">Mission</h3>
              <p className="text-gray-600 leading-relaxed">
                Give every story of kindness a chance to be heard, trusted, and turned into real action by the community.
              </p>
            </div>
            <div className="glass rounded-3xl p-8 shadow-soft">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-tblue/10">
                <Eye className="h-8 w-8 text-tblue" />
              </div>
              <h3 className="font-display mb-4 font-bold text-2xl text-dblue">Vision</h3>
              <p className="text-gray-600 leading-relaxed">
                Become a transparent, safe, and approachable community crowdfunding platform, where trust is built with data, updates, and accountability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core values */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="font-display mb-4 font-bold text-3xl text-dblue md:text-4xl">
              Core values
            </h2>
            <p className="mx-auto max-w-2xl text-gray-600">
              The principles behind everything we do
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-tblue/10">
                <Eye className="h-7 w-7 text-tblue" />
              </div>
              <h3 className="mb-2 font-bold text-dblue">Transparency</h3>
              <p className="text-sm text-gray-600">Every campaign shows its goal, how much has arrived, and its updates.</p>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-pgreen/10">
                <ShieldCheck className="h-7 w-7 text-pgreen" />
              </div>
              <h3 className="mb-2 font-bold text-dblue">Trust</h3>
              <p className="text-sm text-gray-600">The system is built to verify, moderate, and protect users.</p>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ebrown/10">
                <Users className="h-7 w-7 text-ebrown" />
              </div>
              <h3 className="mb-2 font-bold text-dblue">Connect</h3>
              <p className="text-sm text-gray-600">Creators and Backers can follow, interact, and take part together.</p>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-pgreen/10">
                <HeartHandshake className="h-7 w-7 text-pgreen" />
              </div>
              <h3 className="mb-2 font-bold text-dblue">Humanity</h3>
              <p className="text-sm text-gray-600">Every contribution, however small, can make a difference.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How the platform works */}
      <section className="px-6 py-20 bg-cream">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="font-display mb-4 font-bold text-3xl text-dblue md:text-4xl">
              How the platform works
            </h2>
            <p className="mx-auto max-w-2xl text-gray-600">
              From a draft campaign to a bank transfer, in three steps
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="relative">
              <div className="glass rounded-3xl p-8 shadow-soft">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-pgreen to-fgreen text-white font-display font-bold text-2xl">
                  1
                </div>
                <h3 className="font-display mb-3 font-bold text-xl text-dblue">Share the story</h3>
                <p className="text-gray-600">
                  The creator launches a campaign and presents the goal, images, and a plan for how the funds will be used.
                </p>
              </div>
            </div>
            <div className="relative">
              <div className="glass rounded-3xl p-8 shadow-soft">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-fgreen to-tblue text-white font-display font-bold text-2xl">
                  2
                </div>
                <h3 className="font-display mb-3 font-bold text-xl text-dblue">Community alongside you</h3>
                <p className="text-gray-600">
                  Backers search, contribute, follow progress, and receive updates.
                </p>
              </div>
            </div>
            <div className="relative">
              <div className="glass rounded-3xl p-8 shadow-soft">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-tblue to-ebrown text-white font-display font-bold text-2xl">
                  3
                </div>
                <h3 className="font-display mb-3 font-bold text-xl text-dblue">Transparent results</h3>
                <p className="text-gray-600">
                  The campaign posts progress, reports how funds are used, and keeps the community's trust.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transparency and safety commitment */}
      <section className="px-6 py-20 bg-cream">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="font-display mb-4 font-bold text-3xl text-dblue md:text-4xl">
              Transparency & safety commitment
            </h2>
            <p className="mx-auto max-w-2xl text-gray-600">
              We aim for a process that is clear, easy to follow, and open to checking the facts
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pgreen/10">
                  <CheckCircle2 className="h-5 w-5 text-pgreen" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">Track progress</h3>
                  <p className="text-sm text-gray-600">Regular updates on campaign progress</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tblue/10">
                  <CheckCircle2 className="h-5 w-5 text-tblue" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">Update from Creator</h3>
                  <p className="text-sm text-gray-600">Get updates directly from the campaign creator</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pgreen/10">
                  <CheckCircle2 className="h-5 w-5 text-pgreen" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">Check transaction</h3>
                  <p className="text-sm text-gray-600">Track contributions transparently</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tblue/10">
                  <ShieldCheck className="h-5 w-5 text-tblue" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">KYC support</h3>
                  <p className="text-sm text-gray-600">Identity verification when needed</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pgreen/10">
                  <CheckCircle2 className="h-5 w-5 text-pgreen" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">Report a violation</h3>
                  <p className="text-sm text-gray-600">A way to report and handle issues when needed</p>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ebrown/10">
                  <ShieldCheck className="h-5 w-5 text-ebrown" />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-dblue">Information security</h3>
                  <p className="text-sm text-gray-600">Data is protected and processed securely</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        className="relative overflow-hidden px-6 py-20"
        style={{
          background: 'linear-gradient(135deg, var(--app-pgreen, #2E8B57) 0%, var(--app-fgreen, #6BCB77) 50%, var(--app-tblue, #2F80ED) 100%)'
        }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[10%] top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute right-[10%] bottom-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <h2 className="font-display mb-4 font-black text-3xl text-white md:text-4xl">
            Ready to share a story of kindness?
          </h2>
          <p className="mb-8 text-lg text-white/90">
            Browse campaigns that still need backers, or open your own.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/projects"
              className="rounded-3xl bg-white px-8 py-4 font-bold text-pgreen transition-all hover:shadow-lg"
            >
              Explore campaigns
            </Link>
            <Link
              href="/campaigns/create"
              className="rounded-3xl border-2 border-white px-8 py-4 font-bold text-white transition-all hover:bg-white/10"
            >
              Start fundraising
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
