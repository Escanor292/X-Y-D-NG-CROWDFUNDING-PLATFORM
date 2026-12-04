import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const ACADEMIC_SLIDES_2: PresentationSlide[] = [
  {
    kicker: "Slide 29",
    title: "ACTOR: USERS",
    body: "4 main roles",
    blocks: [
      {
        heading: "GUEST",
        bullets: [
          "View public campaigns.",
          "Search and read the Blog.",
          "Support without a reward, by email.",
          "Log in when you want to order a Reward.",
          "Condition: only ACTIVE campaigns are shown.",
        ],
      },
      {
        heading: "BACKER",
        bullets: [
          "Support without a reward.",
          "Order a Reward.",
          "Track the Library and documents.",
          "Chat with the Creator.",
          "Report a campaign.",
          "Follow projects.",
          "Condition: the campaign is still valid, has spots left, and meets the transaction rules.",
        ],
      },
      {
        heading: "CREATOR",
        bullets: [
          "Complete KYC/KYB.",
          "Create and manage Projects, Campaigns, and Rewards.",
          "Post campaign updates.",
          "Confirm delivery.",
          "Review the statement.",
          "Condition: the profile is verified before a Campaign can move to ACTIVE.",
        ],
      },
      {
        heading: "ADMIN",
        bullets: [
          "Review KYC.",
          "Review Campaigns and Blog posts.",
          "Reconcile transactions.",
          "Process refunds.",
          "Lock accounts that break the rules.",
          "Review the Audit Log.",
          "Principle: every important admin action is recorded in history.",
        ],
      },
    ],
    note: "Roles and their acceptance conditions are described in the Actor and User Story sections of the document.",
  },
  {
    kicker: "Slide 30",
    title: "ACTOR: ORGANIZATIONS",
    body: "Organization Creators and organization Backers",
    blocks: [
      {
        heading: "ORGANIZATION CREATOR",
        bullets: [
          "An organization can use the platform as a project creator.",
          "Information to verify:",
          "Tax ID · Business license · Legal entity details",
          "They can",
          "Create and manage Campaigns.",
          "Fundraise.",
          "Take pre-orders.",
          "Sell products.",
          "Confirm delivery.",
          "Track and reconcile transactions.",
          "Principle",
          "The platform provides transaction and connection infrastructure. It does not become the seller on behalf of the organization.",
        ],
      },
      {
        heading: "ORGANIZATION BACKER",
        bullets: [
          "An organization can join as a supporter or a buyer.",
          "They can:",
          "Support fundraising.",
          "Order a Reward.",
          "Track transactions.",
          "Manage the account's Library and documents.",
          "Limits",
          "The current model has no equity investment or profit-sharing mechanism.",
          "Permissions",
          "Organizations use the matching user role and cannot access system administration.",
        ],
      },
    ],
    note: "Rules for organization accounts come from the organization Actor section of the document.",
  },
  {
    kicker: "Slide 31",
    title: "ACTOR: THE SYSTEM",
    body: "The system and its main parts",
    paragraphs: [
      { text: "The system is an automated actor. It does not take actions the way a person does." },
    ],
    blocks: [
      {
        heading: "1. Payments",
        bullets: [
          "Supports 4 channels: e-wallets, international cards, NAPAS, and VietQR",
          "Creates a transaction in PENDING",
          "Moves to SUCCESS only after reconciliation with the intermediary account",
        ],
      },
      {
        heading: "2. Business data",
        bullets: [
          "Manages Users, KYC, Campaigns, Pledges, Invoices, Certificates, and the Library",
          "A PENDING transaction is not counted in the amount raised",
          "A FAILED transaction does not issue a reward or a document",
        ],
      },
      {
        heading: "3. Documents and rewards",
        bullets: [
          "A successful donation → issue TT-UH",
          "A successful Reward → issue INV- and add the reward to the Library",
          "A refund → revoke the reward entitlement already issued",
          "Do not create a duplicate reward when one transaction is settled more than once",
        ],
      },
      {
        heading: "4. Deadlines and money",
        bullets: [
          "Track SLA = promised deadline + 2 days",
          "Money is held, paid out, or refunded per order",
          "Pay the creator only when the campaign is closed and the order qualifies",
        ],
      },
      {
        heading: "5. Infrastructure",
        bullets: [
          "SQL Server: business data, the transaction ledger, and chat",
          "Redis: campaign and statistics cache",
          "Cloudinary: image storage",
        ],
      },
    ],
  },
  {
    kicker: "Slide 32",
    title: "USER STORY & AC: GUEST",
    body: "Guest — not logged in",
    blocks: [
      {
        heading: "US-G01 | View campaigns",
        bullets: [
          "View the list and details of campaigns that are running",
          "Show only campaigns with status ACTIVE",
          "Category filters must match the label exactly",
        ],
      },
      {
        heading: "US-G02 | Create an account",
        bullets: [
          "Register to order a Reward and use the Library",
          "New accounts default to the BACKER role",
          "An email that already exists cannot create a duplicate account",
        ],
      },
      {
        heading: "US-G03 | Support without a reward",
        bullets: [
          "Can support with Gmail without logging in",
          "A no-reward donation creates a pledge in PENDING",
          "After a successful settle, the system emails TT-UH",
        ],
      },
      {
        heading: "US-G04 | Read content",
        bullets: [
          "View posts that have been published",
          "Posts that are not approved do not appear on public pages",
          "Guests cannot access the admin area",
        ],
      },
      {
        heading: "Main principle",
        bullets: [
          "Guests can explore and support without a reward, but must log in to receive a Reward and use the Library.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 33",
    title: "USER STORY & AC: BACKER",
    body: "Backer — supporter / customer",
    blocks: [
      {
        heading: "US-B01 | Support without a reward",
        bullets: [
          "Donations always use ONLINE payment",
          "No document is issued before settle",
          "On success → email the supporter and save the document in the Library",
        ],
      },
      {
        heading: "US-B02 | Order a Reward",
        bullets: [
          "Must be logged in to order a tier that includes a reward",
          "After successful payment, digital rewards are added to the Library",
          "Do not create an order when spots are gone or the offer has expired",
        ],
      },
      {
        heading: "US-B03 | Refunds",
        bullets: [
          "Orders past SLA = promised deadline + 2 days are refunded",
          "A refund also revokes the reward already issued",
          "One late order does not affect orders that are already complete",
        ],
      },
      {
        heading: "US-B04 | Tip",
        bullets: [
          "Let the user choose the tip amount",
          "A tip does not change the Reward price",
          "A tip does not change the fee rate on the Reward portion",
        ],
      },
      {
        heading: "US-B05 | Message the Creator",
        bullets: [
          "A logged-in Backer can message the Creator",
          "Conversation content is stored separately from transaction data",
          "Chat does not change the financial figures",
        ],
      },
      {
        heading: "US-B06 | Report a campaign",
        bullets: [
          "A Backer can report a violation",
          "The report is tied to the campaign and the sender",
          "Only Admin can change the handling status",
        ],
      },
    ],
  },
  {
    kicker: "Slide 34",
    title: "USER STORY & AC: CREATOR",
    body: "Creator — project creator",
    blocks: [
      {
        heading: "US-C01 | Verify identity",
        bullets: [
          "Submit a national ID and complete KYC",
          "If required information is missing, the profile is rejected",
          "An unverified Campaign cannot move to ACTIVE",
        ],
      },
      {
        heading: "US-C02 | Create a campaign",
        bullets: [
          "A campaign can combine:",
          "No-reward support",
          "Reward / Pre-order",
          "Donation → TT-UH",
          "Reward → INV- and the Library",
          "A campaign must have a valid fundraising goal and the required content",
        ],
      },
      {
        heading: "US-C03 | Review the statement",
        bullets: [
          "SUCCESS, refunds, and payouts are recorded as separate transaction lines",
          "The Creator cannot edit reconciliation data that has already been recorded",
          "Transaction history is not deleted",
        ],
      },
      {
        heading: "US-C04 | Confirm delivery",
        bullets: [
          "The Creator confirms shipment or that the item is ready for local handover",
          "Orders past the SLA do not qualify for payout",
          "A completed order is not affected by another order still in progress",
        ],
      },
      {
        heading: "US-C05 | Update the campaign",
        bullets: [
          "The Creator can post progress updates for Backers",
          "Update content is classified by moderation status",
          "A rejected post must store the reason and the reviewer",
        ],
      },
      {
        heading: "US-C06 | Organization creator",
        bullets: [
          "The organization provides a tax ID and a business license",
          "A campaign can go public only after the profile is approved",
          "The organization creator is responsible for their own VAT invoices",
        ],
      },
    ],
  },
  {
    kicker: "Slide 35",
    title: "USER STORY & AC: PROFILES, FOLLOWS & CONTROLS",
    blocks: [
      {
        heading: "Creator — content and profile management",
      },
      {
        heading: "US-C07 | Edit a campaign",
        bullets: [
          "Allow edits to a DRAFT campaign or a rejected campaign",
          "An ACTIVE campaign cannot freely change important details after transactions exist",
          "After a rejected campaign is edited, it must be resubmitted for review",
        ],
      },
      {
        heading: "US-C08 | Public profile",
        bullets: [
          "The Creator can arrange the content on the profile",
          "Changes take effect only after Save draft → Publish",
          "The public profile does not replace KYC status",
        ],
      },
      {
        heading: "Backer — following",
      },
      {
        heading: "US-B07 | Follow a Creator / Campaign",
        bullets: [
          "A logged-in user can follow a Creator or a campaign",
          "Following sends a notice when there is a new update",
          "Unfollowing does not erase transaction history or documents",
        ],
      },
      {
        heading: "Admin — control and traceability",
      },
      {
        heading: "US-A05 | Audit Log",
        bullets: [
          "Important Admin actions are written to the Audit Log",
          "This includes locking accounts, reviews, and settles",
          "The Audit Log must not change transaction data",
        ],
      },
      {
        heading: "Control principle",
        bullets: [
          "Every important change needs a clear status, a reason, and a way to trace it.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 36",
    title: "USER STORY & AC: ADMIN AND SYSTEM",
    blocks: [
      { heading: "Admin — system administration" },
      {
        heading: "US-A01 | Manage eKYC",
        bullets: [
          "eKYC can be turned on or off from the admin page.",
          "When eKYC is off, Creators move to manual verification.",
          "eKYC status changes are stored in the system.",
        ],
      },
      {
        heading: "US-A02 | Reconcile and settle",
        bullets: [
          "Admin settles transactions through the intermediary account.",
          "TT-UH is issued only when the transaction is SUCCESS.",
          "A Reward pledge does not use the Donation document flow.",
        ],
      },
      {
        heading: "US-A03 | Moderation",
        bullets: [
          "Admin can approve or reject KYC, campaigns, and blog posts.",
          "A rejection must include a reason.",
          "Rejected content is not made public.",
        ],
      },
      {
        heading: "US-A04 | Lock an account",
        bullets: [
          "Lock an account that breaks the rules so it cannot create new transactions or campaigns.",
          "Do not delete pledges and documents that already exist.",
          "Every account lock is written to the Audit Log.",
        ],
      },
      { heading: "System — automated system" },
      {
        heading: "US-S01 | Issue rewards",
        bullets: [
          "Issue a reward only after the pledge moves to SUCCESS.",
          "Do not issue a duplicate when the same transaction is processed more than once.",
        ],
      },
      {
        heading: "US-S02 | Refund and revoke",
        bullets: [
          "On refund, the system revokes the reward that was issued.",
          "Transaction history is kept for reconciliation.",
        ],
      },
      {
        heading: "US-S03 | Cache",
        bullets: [
          "Cache campaigns and statistics for 300 seconds.",
          "If Redis fails, the system reads from the database.",
        ],
      },
      {
        heading: "US-S04 | Document control",
        bullets: [
          "PENDING does not issue a document or a reward.",
          "A successful donation issues TT-UH; a successful Reward issues INV- and the matching reward.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 37",
    title: "LOCKED USER GOALS",
    body: "User goals, locked together with the story list on slides 32–36.",
    table: {
      headers: ["Actor", "User goal", "Primary stories"],
      rows: [
        ["Guest", "View campaigns and support without an account", "US-G01 · US-G03"],
        ["Backer", "Order a Reward and receive the reward and documents", "US-B01 · US-B02"],
        ["Creator", "Fundraise and keep a brand profile", "US-C01 · US-C02"],
        ["Admin", "Moderate and reconcile the right orders", "US-A02 · US-A03"],
        ["System", "Grant benefits only when the conditions are met, with no duplicates", "US-S01 · US-S04"],
      ],
    },
  },
];
