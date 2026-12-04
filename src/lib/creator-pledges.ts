/**
 * Which pledges belong to a creator.
 *
 * Two shapes exist: a campaign order (the pledge points at the campaign) and a post-campaign
 * shop order (the pledge has no campaign of its own, and the reward is what links it back to the
 * creator's campaign or project). Both must count as the creator's income and orders.
 */
/**
 * Whether one loaded pledge belongs to a creator, mirroring `creatorPledgesWhere`.
 * Keep both in this file so a page that lists an order and an API that acts on it cannot disagree.
 */
export function isCreatorPledgeOwner(
  pledge: {
    campaigns?: { creatorId: string } | null;
    rewards?: {
      campaigns?: { creatorId: string } | null;
      projects?: { creatorId: string } | null;
    } | null;
  },
  creatorId: string,
) {
  return (
    pledge.campaigns?.creatorId === creatorId ||
    pledge.rewards?.campaigns?.creatorId === creatorId ||
    pledge.rewards?.projects?.creatorId === creatorId
  );
}

export function creatorPledgesWhere(creatorId: string) {
  return {
    OR: [
      { campaigns: { creatorId } },
      {
        campaignId: null,
        rewards: { OR: [{ campaigns: { creatorId } }, { projects: { creatorId } }] },
      },
    ],
  };
}
