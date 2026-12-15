import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { ProjectDetailPageClient } from './ProjectDetailPageClient';
import { buildSocialMetadata } from '@/lib/seo';
import { getPublicProjectDetail } from '@/lib/project/get-public-project-detail';

interface ProjectPageProps {
    params: Promise<{ projectId: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
    const { projectId } = await params;
    const { prisma } = await import('@/lib/prisma');
    const project = await prisma.projects.findUnique({
        where: { id: projectId },
        select: { title: true, description: true, coverImage: true, isLocked: true, memberAccess: true, updatedAt: true },
    });
    if (!project || project.isLocked || project.memberAccess === "MEMBERS") {
        return { title: 'Project', robots: { index: false, follow: false } };
    }
    return buildSocialMetadata({
        title: project.title,
        description: project.description,
        path: `/projects/${projectId}`,
        image: project.coverImage,
        modifiedTime: project.updatedAt.toISOString(),
    });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
    const { projectId } = await params;
    const session = await auth();
    const viewer = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
    const project = await getPublicProjectDetail(projectId, {
        id: viewer?.id,
        isAdmin: viewer?.role === "ADMIN" || viewer?.isAdmin === true,
    });

    if (!project) {
        notFound();
    }

    const isOwner = Boolean(session?.user && (session.user as any).id === project.creatorId);
    const isAdmin = (session?.user as any)?.role === 'ADMIN' || (session?.user as any)?.isAdmin === true;
    if (project.isLocked && !isOwner && !isAdmin) {
        return (
            <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[0.6875rem] font-black uppercase tracking-widest text-amber-700">
                    Members
                </span>
                <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900">{project.title}</h1>
                {project.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{project.description}</p>
                ) : null}
                <p className="mt-4 text-sm text-slate-500">
                    Dự án này chỉ mở cho hội viên của chủ dự án.
                    {project.memberMinAmount
                        ? ` Gói thấp nhất đang mở: ${project.memberMinAmount.toLocaleString('vi-VN')}đ.`
                        : ''}
                </p>
                <Link
                    href={`/profile/${project.creatorId}`}
                    className="mt-6 inline-flex items-center rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
                >
                    Xem gói hội viên
                </Link>
            </main>
        );
    }

    return (
        <ProjectDetailPageClient
            project={project}
            isOwner={!!isOwner}
        />
    );
}
