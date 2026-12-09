import { creatorPledgesWhere, isCreatorPledgeOwner } from "@/lib/creator-pledges";

const OWNER = "creator-1";

describe("creator pledge ownership", () => {
  it("accepts an order bought directly from the creator's campaign", () => {
    expect(isCreatorPledgeOwner({ campaigns: { creatorId: OWNER } }, OWNER)).toBe(true);
  });

  it("accepts a post-campaign shop order through the campaign behind the reward", () => {
    expect(
      isCreatorPledgeOwner({ campaigns: null, rewards: { campaigns: { creatorId: OWNER } } }, OWNER),
    ).toBe(true);
  });

  it("accepts a shop order whose reward belongs to the creator's project", () => {
    expect(
      isCreatorPledgeOwner({ campaigns: null, rewards: { campaigns: null, projects: { creatorId: OWNER } } }, OWNER),
    ).toBe(true);
  });

  it("rejects an order that belongs to someone else, or to nobody", () => {
    expect(isCreatorPledgeOwner({ campaigns: { creatorId: "other" } }, OWNER)).toBe(false);
    expect(isCreatorPledgeOwner({ campaigns: null, rewards: null }, OWNER)).toBe(false);
    expect(isCreatorPledgeOwner({}, OWNER)).toBe(false);
  });

  it("matches the filter used to list a creator's orders", () => {
    // The page lists orders with this filter and the ship route checks the loaded row: both must
    // describe the same two shapes or the list will offer a button the API refuses.
    const where = creatorPledgesWhere(OWNER);
    expect(where.OR).toEqual([
      { campaigns: { creatorId: OWNER } },
      {
        campaignId: null,
        rewards: { OR: [{ campaigns: { creatorId: OWNER } }, { projects: { creatorId: OWNER } }] },
      },
    ]);
    expect(isCreatorPledgeOwner({ campaigns: { creatorId: OWNER } }, OWNER)).toBe(true);
    expect(isCreatorPledgeOwner({ campaigns: null, rewards: { projects: { creatorId: OWNER } } }, OWNER)).toBe(true);
  });
});
