import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Eye, Sparkles } from 'lucide-react';
import ProfileCustomizationEditor from '@/components/profile/ProfileCustomizationEditor';
import { userHasPermission } from '@/lib/permissions';

interface CustomizeProfilePageProps {
  params: Promise<{ userId: string }>;
}

export default async function CustomizeProfilePage({ params }: CustomizeProfilePageProps) {
  const { userId } = await params;
  const session = await auth();
  if (!session?.user) redirect('/auth/login');

  const sessionUserId = session.user.id ?? (session.user.email
    ? (await prisma.users.findUnique({ where: { email: session.user.email }, select: { id: true } }))?.id
    : undefined);

  if (!sessionUserId || sessionUserId !== userId) redirect(`/profile/${userId}`);
  if (!(await userHasPermission(session.user as any, 'profile.customize'))) redirect(`/profile/${userId}`);

  const user = await prisma.users.findUnique({ where: { id: userId }, select: { id: true, name: true } });
  if (!user) notFound();

  return (
    <main className="min-h-screen bg-gradient-to-b from-cream via-white to-fgreen/5 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href={`/profile/${userId}`} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-gray-500 transition hover:text-pgreen">
              <ArrowLeft size={16} /> Back to profile
            </Link>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-pgreen/10 p-3 text-pgreen"><Sparkles size={24} /></div>
              <div>
                <h1 className="font-display text-3xl font-black tracking-tight text-dblue sm:text-4xl">Customize profile</h1>
                <p className="mt-1 text-sm text-gray-500">Design a space for {user.name || 'you'} that fits their personality or project.</p>
              </div>
            </div>
          </div>

        </div>
        <ProfileCustomizationEditor />
      </div>
    </main>
  );
}
