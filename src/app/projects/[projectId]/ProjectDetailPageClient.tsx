'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProjectDetailClient from './ProjectDetailClient';
import { PublicProjectDetail } from '@/types/project-detail';
import OwnerEditPanel from '@/components/OwnerEditPanel';
import { ProjectFormDialog } from '@/components/dashboard/ProjectFormDialog';
import { OwnerPageFrame } from '@/components/owner/OwnerPageFrame';
import { OwnerOnly } from '@/components/owner/OwnerViewContext';
import MemberAccessEditor from '@/components/project/MemberAccessEditor';

interface ProjectDetailPageClientProps {
  project: PublicProjectDetail;
  isOwner: boolean;
  memberAccess?: string;
  memberMinAmount?: number | null;
}

export function ProjectDetailPageClient({
  project,
  isOwner,
  memberAccess = project.memberAccess || 'PUBLIC',
  memberMinAmount = project.memberMinAmount ?? null,
}: ProjectDetailPageClientProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState('basic');
  const [accessDialogOpen, setAccessDialogOpen] = useState(false);

  const editProject = {
    id: project.id,
    title: project.title,
    slug: project.slug,
    description: project.description,
    coverImage: project.coverImage,
    richDescription: project.richDescription,
    heroBackgroundType: project.heroBackgroundType,
    heroBackgroundConfig: project.heroBackgroundConfig,
    linkedBlogPostIds: project.linkedBlogPostIds || [],
    linkedRewardIds: project.linkedRewardIds || [],
  };

  return (
    <OwnerPageFrame isOwner={isOwner} kind="project" id={project.id}>
      <ProjectDetailClient project={project} />
      <OwnerOnly>
        <OwnerEditPanel
          isOwner={isOwner}
          besideEye
          blocks={[
            {
              label: 'Project info',
              description: 'Title, description, cover image, link',
              onEdit: () => {
                setDialogTab('basic');
                setDialogOpen(true);
              },
            },
            {
              label: 'Project product',
              description: 'Attach, detach, or create products for the project — no need to open the campaign',
              onEdit: () => {
                setDialogTab('links');
                setDialogOpen(true);
              },
            },
            {
              label: 'Who can view the project',
              description: 'Public, or limited to members',
              onEdit: () => {
                setAccessDialogOpen(true);
              },
            },
          ]}
        />
        <MemberAccessEditor
          open={accessDialogOpen}
          onOpenChange={setAccessDialogOpen}
          projectId={project.id}
          memberAccess={memberAccess}
          memberMinAmount={memberMinAmount}
        />
      </OwnerOnly>
      <ProjectFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        project={dialogOpen ? editProject : null}
        defaultTab={dialogTab}
        onSuccess={() => {
          setDialogOpen(false);
          router.refresh();
        }}
      />
    </OwnerPageFrame>
  );
}
