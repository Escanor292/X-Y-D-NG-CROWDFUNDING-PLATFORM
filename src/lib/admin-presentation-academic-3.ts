import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const ACADEMIC_SLIDES_3: PresentationSlide[] = [
  {
    kicker: "Slide 43",
    title: "USE CASE: WHO DOES WHAT?",
    blocks: [
      {
        heading: "Guest",
        bullets: [
          "View campaign",
          "Create an account",
          "Support without a reward using Gmail",
        ],
      },
      {
        heading: "Backer",
        bullets: [
          "Order a reward",
          "View the Library",
          "Choose a tip",
          "Chat with the creator",
          "Report a campaign",
        ],
      },
      {
        heading: "Creator",
        bullets: [
          "KYC / KYB",
          "Create and manage campaigns",
          "Manage rewards",
          "Confirm shipment",
          "Track the statement",
        ],
      },
      {
        heading: "Admin / System",
        bullets: [
          "Moderation",
          "Settle transactions",
          "Lock account",
          "Reconcile the escrow account",
          "Issue documents and rewards",
        ],
      },
      {
        heading: "Goal of the use case",
        bullets: [
          "Make clear which actor performs which action, and how the system responds.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 44",
    title: "USE CASE GROUPS",
    blocks: [
      {
        heading: "A. Account",
        bullets: [
          "Sign up and log in",
          "Support without a reward using Gmail",
          "Order a reward while signed in",
          "Upgrade to a creator account",
          "Lock an account that violates the rules",
        ],
      },
      {
        heading: "B. Fundraising",
        bullets: [
          "Create, edit, and manage a campaign",
          "Create and manage rewards",
          "Choose All-or-Nothing or Keep-It-All",
          "Post an update",
          "Manage the blog",
          "Publish a creator profile",
        ],
      },
      {
        heading: "C. Money flow",
        bullets: [
          "Choose a payment method",
          "Create a pledge",
          "Tip",
          "Cash on delivery when the reward allows it",
          "Reconcile and settle",
          "Pay out or refund",
        ],
      },
      {
        heading: "D. Moderation",
        bullets: [
          "KYC / KYB",
          "Manage eKYC",
          "Review campaigns",
          "Review blog posts",
          "Handle reports",
          "Write the audit log",
        ],
      },
    ],
  },
  {
    kicker: "Slide 45",
    title: "USE CASE SPEC UC-01: CREATE A PLEDGE",
    blocks: [
      { heading: "Key facts" },
      {
        heading: "Primary actor",
        bullets: [
          "Guest: when supporting without a reward",
          "Backer: when ordering a reward",
        ],
      },
      {
        heading: "Secondary actor",
        bullets: ["System", "Admin reconciling the escrow account"],
      },
      {
        heading: "Preconditions",
        bullets: [
          "The campaign must be ACTIVE",
          "The campaign must still be within its deadline",
          "The reward must still have quantity left",
          "No reward: only a valid Gmail address is required",
          "With a reward: the user must be signed in",
        ],
      },
      {
        heading: "Main flow",
        bullets: [
          "Choose support without a reward, or a reward",
          "→ Enter Gmail / sign in",
          "→ Create a PENDING pledge",
          "→ Complete payment",
          "→ Admin reconciles",
          "→ Settle as SUCCESS",
        ],
      },
      { heading: "Postconditions" },
      {
        heading: "No reward",
        bullets: [
          "Guest: receives TT-UH by Gmail",
          "Signed-in user: receives Gmail and the document is saved in the Library",
        ],
      },
      {
        heading: "With a reward",
        bullets: [
          "Issue INV-",
          "A digital reward is recorded in the Library",
        ],
      },
      {
        heading: "Exceptions",
        bullets: [
          "Campaign has ended",
          "Reward is sold out",
          "Email is invalid",
          "Reward selected but the user is not signed in → reject",
          "Invalid paymentMethodId → the API returns an error",
        ],
      },
      {
        heading: "Core rules",
        bullets: [
          "PENDING is not counted toward the amount raised.",
          "Only SUCCESS creates a benefit for the user.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 46",
    title: "USE CASE SPEC UC-02: CREATE AND REVIEW A CAMPAIGN",
    blocks: [
      { heading: "Actor" },
      {
        heading: "Primary actor: Creator",
        bullets: ["Secondary actor: Admin"],
      },
      {
        heading: "Preconditions",
        bullets: [
          "The creator profile is VERIFIED",
          "An individual has a valid national ID (CCCD)",
          "An organization has an approved tax ID (MST) or business license (GPKD)",
        ],
      },
      {
        heading: "Main flow",
        bullets: [
          "Create DRAFT → Finish the content → Submit PENDING_REVIEW → Admin reviews → ACTIVE",
        ],
      },
      {
        heading: "Postconditions",
        bullets: [
          "ACTIVE: the campaign may accept pledges",
          "REJECTED: the campaign is not public and must include a rejection reason",
        ],
      },
      {
        heading: "Main checks",
        bullets: [
          "Required information and images are complete",
          "The goal must be greater than 0",
          "The creator must finish KYC/KYB",
          "The goal cannot be lowered by the creator after the campaign is ACTIVE",
        ],
      },
      {
        heading: "Principle",
        bullets: [
          "A campaign is public and can accept transactions only after verification and review are complete.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 47",
    title: "USE CASE SPEC UC-03: SETTLE, PAY OUT, AND REFUND",
    blocks: [
      { heading: "Actor" },
      {
        heading: "Primary actor",
        bullets: [
          "Admin: performs settlement",
          "System: processes payout or refund",
        ],
      },
      {
        heading: "Secondary actor",
        bullets: [
          "Creator: confirms shipment",
          "Backer: receives the document",
        ],
      },
      {
        heading: "Preconditions",
        bullets: [
          "The pledge is PENDING",
          "The payment method is BANK_ESCROW",
          "The amount has been reconciled into the escrow account",
        ],
      },
      {
        heading: "Settlement flow",
        bullets: ["PENDING → Reconcile → SUCCESS → Issue document / reward"],
      },
      {
        heading: "Payout flow",
        bullets: [
          "When:",
          "The campaign has closed",
          "The order has been delivered or marked complete",
          "The order is still within the promised window",
          "→ The system pays the creator",
          "→ The reward portion uses feeRate 8%",
        ],
      },
      {
        heading: "Refund flow",
        bullets: [
          "When:",
          "The order is past the SLA",
          "Or the campaign failed under All-or-Nothing",
          "→ Refund that order only",
          "→ Reclaim rewards already issued",
          "→ Keep the transaction history and statement",
        ],
      },
      {
        heading: "Principle",
        bullets: [
          "Money is handled per order, so one late order does not affect orders that are already complete.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 48",
    title: "ACTIVITY: FROM PAYMENT TO DOCUMENT",
    blocks: [
      {
        heading: "1. Create a pledge",
        bullets: [
          "PENDING",
          "currentAmount is not increased yet",
          "TT-UH is not issued yet",
          "INV- is not issued yet",
          "No reward is issued yet",
        ],
      },
      {
        heading: "2. Payment",
        bullets: [
          "Supported channels:",
          "E-wallet",
          "International card",
          "NAPAS",
          "VietQR",
          "Then open the escrow checkout page.",
        ],
      },
      {
        heading: "3. Reconciliation",
        bullets: [
          "settlePledgeAsPaid",
          "Move the pledge to SUCCESS",
          "Record the money exactly once",
        ],
      },
      {
        heading: "4. Issue benefits",
        bullets: [
          "Donation",
          "TT-UH by Gmail",
          "A signed-in user also gets a copy in the Library",
          "Reward",
          "INV-",
          "A digital reward is added to the Library",
          "A physical reward continues through shipping",
        ],
      },
      {
        heading: "5. Pay out or refund",
        bullets: [
          "Eligible → pay the creator",
          "Past SLA → refund that order",
          "Refund → reclaim rewards already issued",
        ],
      },
      {
        heading: "End-to-end principle",
        bullets: ["PENDING → Reconcile → SUCCESS → Issue benefits → Pay out / refund"],
      },
    ],
  },
  {
    kicker: "Slide 49",
    title: "ERD: HYBRID FUNDRAISING LOOP",
    blocks: [
      {
        heading: "1. Users and verification",
        bullets: [
          "users",
          "→ kyc_info",
          "One-to-one relationship",
          "A user can hold these roles:",
          "ADMIN",
          "BACKER",
          "CREATOR_PENDING",
          "CREATOR",
          "Also stored:",
          "isOrganization",
          "isAdmin",
        ],
      },
      {
        heading: "2. Fundraising structure",
        bullets: [
          "users",
          "→ projects",
          "→ campaigns",
          "→ rewards",
          "A campaign supports:",
          "DONATION",
          "REWARD",
          "All-or-Nothing (AoN)",
          "Keep-It-All (KIA)",
        ],
      },
      {
        heading: "3. Money flow",
        bullets: [
          "campaigns",
          "→ pledges",
          "A pledge can link to:",
          "Donation Certificate (TT-UH)",
          "Invoice (INV-)",
          "Digital Reward Asset",
        ],
      },
      {
        heading: "4. System controls",
        bullets: [
          "Supporting pieces:",
          "Campaign Reports",
          "Audit Logs",
          "Blacklist",
          "Blog and review status",
        ],
      },
      {
        heading: "What the ERD means",
        bullets: [
          "The data model links the whole path from account → campaign → transaction → document → reward → control.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 50",
    title: "DATA RELATIONSHIPS AND PRISMA",
    body: "Main relationships",
    table: {
      headers: ["Relationship", "Meaning"],
      rows: [
        ["Users → Campaigns", "One creator can create many campaigns"],
        ["Users → Pledges", "One backer can have many pledges"],
        ["Campaigns → Pledges", "One campaign receives many transactions"],
        ["Pledge → TT-UH", "A successful donation has one document"],
        ["Pledge → INV-", "A reward has one system receipt/invoice"],
        ["Pledge → Digital Asset", "One transaction can issue many digital assets"],
        ["Users → KYC", "Each account has one verification profile"],
      ],
    },
    blocks: [
      { heading: "Key data fields" },
      {
        heading: "users",
        bullets: ["role", "isOrganization", "isAdmin"],
      },
      {
        heading: "kyc_info",
        bullets: [
          "Verification images",
          "Consent timestamp",
          "eKYC details",
          "Rejection reason",
        ],
      },
      {
        heading: "campaigns",
        bullets: ["feeRate", "fundingModel", "status"],
      },
      {
        heading: "Campaign status",
        bullets: ["DRAFT → PENDING_REVIEW → ACTIVE → SUCCESS / FAILED / CANCELED"],
      },
      {
        heading: "Design principle",
        bullets: [
          "There is no separate Library table; digital rewards are managed through reward_digital_assets.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 51",
    title: "LEVEL 0 AND LEVEL 1 MODULES",
    body: "Level 0 is M0 Tử Tế Fund. Level 1 is M01–M06. Child functions are on the next three slides.",
    table: {
      headers: ["Code", "Module", "Goal", "Main files"],
      rows: [
        ["M01", "Verification", "Only an approved creator can publish a campaign", "kyc.ts · platform-settings.ts"],
        ["M02", "Campaign", "Create, submit for review, and move a campaign to ACTIVE", "campaign-lifecycle.ts"],
        ["M03", "Transactions", "Create a pledge only when the rules pass, and do not add money while PENDING", "payment/create-pledge.ts"],
        ["M04", "Documents and Library", "TT-UH, INV-, or a digital reward is issued only after SUCCESS", "digital-warehouse.ts · invoice-generator.ts"],
        ["M05", "Money reconciliation", "Hold, pay out, or refund per order", "money-buckets.ts · ship-sla.ts"],
        ["M06", "Moderation", "Review content, receive reports, and write the audit log", "moderation.ts · audit.ts"],
      ],
    },
  },
  {
    kicker: "Slide 52",
    title: "M01 · M02 — GOALS AND CHILD FUNCTIONS",
    cards: [
      {
        title: "M01 Verification",
        body: "Goal: an individual or organization profile is approved before a campaign is ACTIVE. Child functions: submit a national ID (CCCD), read the QR code, eKYC or a manual form, approve or reject with a reason, turn eKYC on or off.",
      },
      {
        title: "M02 Campaign",
        body: "Goal: one campaign can include support without a reward and rewards. Child functions: create a DRAFT, reward tiers, choose All-or-Nothing or Keep-It-All, submit PENDING_REVIEW, admin sets ACTIVE or REJECTED.",
      },
    ],
  },
  {
    kicker: "Slide 53",
    title: "M03 · M04 — GOALS AND CHILD FUNCTIONS",
    cards: [
      {
        title: "M03 Transactions",
        body: "Goal: accept support or a reward order while the campaign is still valid. Child functions: check ACTIVE, deadline, and quantity, Gmail or sign-in, create a PENDING pledge, reject an invalid paymentMethodId.",
      },
      {
        title: "M04 Documents and Library",
        body: "Goal: benefits exist only after SUCCESS, and are never issued twice. Child functions: TT-UH by Gmail, save to the Library if signed in, INV- and digital rewards, reclaim rewards on refund.",
      },
    ],
  },
  {
    kicker: "Slide 54",
    title: "M05 · M06 — GOALS AND CHILD FUNCTIONS",
    cards: [
      {
        title: "M05 Money reconciliation",
        body: "Goal: money follows each order, so one late order does not block a finished order. Child functions: settle once, pay out when eligible, 8% reward fee, 0% donation fee, refund past the SLA.",
      },
      {
        title: "M06 Moderation",
        body: "Goal: public content has been reviewed and admin actions can be traced. Child functions: queues for KYC, campaigns, blog, and reports, account lock, audit log.",
      },
    ],
    note: "Redis only caches for 300 seconds. It is not a business module.",
  },
  {
    kicker: "Slide 55",
    title: "LEVEL 0 DFD",
    body: "One process. Four external actors. Generated from the module list.",
    figures: [
      { key: "dfd-cap-0.png", alt: "Level 0 DFD for Tử Tế Fund", caption: "Diagram generated in code. Source: module M0 and the actors on slides 29–31." },
    ],
  },
  {
    kicker: "Slide 56",
    title: "LEVEL 1 DFD",
    body: "Split process 0 into M01–M06 and four data stores.",
    figures: [
      { key: "dfd-cap-1.png", alt: "Level 1 DFD with six modules", caption: "D1 profiles, D2 campaigns, D3 pledges, D4 documents." },
    ],
  },
  {
    kicker: "Slide 57",
    title: "DATA FLOW SPEC DF-01",
    table: {
      headers: ["Item", "Content"],
      rows: [
        ["Name", "DF-01 Create a pledge"],
        ["Description", "A guest or backer sends support data into M03"],
        ["Actors", "Guest, Backer, System"],
        ["Preconditions", "Campaign is ACTIVE, still open, and still has quantity"],
        ["Input", "Gmail or session, amount, rewardId, tip"],
        ["Main flow", "Enter data → PENDING pledge → money is not added yet"],
        ["Exceptions", "Ended, sold out, not signed in when a reward is selected, invalid paymentMethodId"],
      ],
    },
  },
  {
    kicker: "Slide 58",
    title: "DATA FLOW SPEC DF-02",
    table: {
      headers: ["Item", "Content"],
      rows: [
        ["Name", "DF-02 Settle and issue documents"],
        ["Description", "Admin reconciles, M05 records SUCCESS, M04 issues benefits"],
        ["Actors", "Admin, System, Creator"],
        ["Preconditions", "Pledge is PENDING and the money is in the escrow account"],
        ["Input", "pledgeId, reconciliation result, delivery deadline"],
        ["Main flow", "Settle once → TT-UH or INV- → Library"],
        ["Exceptions", "A second settle does not issue a duplicate. Past the SLA, refund and reclaim the reward"],
      ],
    },
  },
  {
    kicker: "Slide 59",
    title: "LEVEL 0 USE CASES",
    body: "The system is one block. Actors stand outside it. Each use case comes from one module.",
    table: {
      headers: ["Code", "Model name", "Actor", "Module"],
      rows: [
        ["UC-01", "Create a pledge", "Guest, Backer", "M03"],
        ["UC-02", "Create and review a campaign", "Creator, Admin", "M02"],
        ["UC-03", "Settle, pay out, and refund", "Admin, System", "M05"],
        ["UC-04", "Verify a profile", "Creator, Admin", "M01"],
        ["UC-05", "Issue documents and rewards", "System", "M04"],
        ["UC-06", "Moderate content", "Admin", "M06"],
      ],
    },
    note: "Actors: Guest, Backer, Creator, Admin, System. The full list is on slides 29–31.",
  },
  {
    kicker: "Slide 60",
    title: "SPECS AND ACTIVITY",
    body: "Three core use cases are specified. The other three follow the module's child functions.",
    table: {
      headers: ["Code", "Spec", "Activity"],
      rows: [
        ["UC-01", "Slide 44", "Slide 47: PENDING → SUCCESS → document"],
        ["UC-02", "Slide 45", "DRAFT → PENDING_REVIEW → ACTIVE"],
        ["UC-03", "Slide 46", "Settle → pay out or refund per order"],
        ["UC-04", "M01", "Submit profile → review → VERIFIED"],
        ["UC-05", "M04", "SUCCESS → TT-UH or INV- → Library"],
        ["UC-06", "M06", "Queue → approve or reject → audit log"],
      ],
    },
  },
  {
    kicker: "Slide 61",
    title: "FEE MODEL",
    blocks: [
      {
        heading: "Principle",
        bullets: ["The platform fee is not added on top of the price the backer pays."],
      },
      {
        heading: "Reward",
        bullets: [
          "Backer pays",
          "Reward price",
          "Tip, if the user chooses one",
          "Platform keeps",
          "8% of the reward portion",
          "Creator receives",
          "The remainder after the fee",
          "When",
          "After the campaign closes and the order is eligible for payout",
        ],
      },
      {
        heading: "Donation",
        bullets: [
          "Backer pays",
          "Support amount",
          "Tip, if chosen",
          "Platform keeps",
          "0% of the donation",
          "Creator / project receives",
          "The support amount after the transaction is settled",
          "Document",
          "TT-UH is issued only after SUCCESS",
        ],
      },
      {
        heading: "In-stock goods / COD",
        bullets: [
          "No tip",
          "Does not go through the tip flow",
          "Cash on delivery appears only when the reward allows it",
        ],
      },
      {
        heading: "Rule",
        bullets: [
          "Do not fold gateway fees into the platform fee, and do not add the platform fee directly onto the reward price.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 62",
    title: "KEEPING CREATORS AND PRODUCT SCOPE",
    blocks: [
      {
        heading: "Features already shipped",
        bullets: [
          "Campaign updates",
          "Blog and the review process",
          "Community chat",
          "Public profile",
          "Notifications",
          "Library after payment",
          "System banner",
        ],
      },
      {
        heading: "Models not built yet",
        bullets: [
          "Video production packages",
          "Full-service marketing packages",
          "Monthly subscription",
          "Equity crowdfunding",
        ],
      },
      {
        heading: "Not in P0",
        bullets: [
          "Staff accounts",
          "Automatic trust score",
          "Deputy admin",
        ],
      },
      {
        heading: "Service revenue direction",
        bullets: [
          "Paid services for creators are considered only after:",
          "The 8% reward take rate and escrow reconciliation are running steadily.",
        ],
      },
      {
        heading: "Current status",
        bullets: ["Add-on services are not recorded as current revenue."],
      },
    ],
  },
  {
    kicker: "Slide 63",
    title: "PCA, TEST PLAN & TEST RESULT",
    paragraphs: [
      { text: "Baseline" },
      { text: "PRD: 07/09/2026" },
      { text: "Test Lead: Nguyễn Quách Phú Tài" },
      { text: "Main test scope" },
    ],
    table: {
      headers: ["Code", "Scenario", "Expected result"],
      rows: [
        ["TR-01", "Donation by guest / backer", "Gmail, no cash on delivery"],
        ["TR-02", "Order a reward while signed out", "API rejects it and does not create a pledge"],
        ["TR-03", "Settle a donation", "TT-UH is sent on the correct channel"],
        ["TR-04", "Refund a reward", "Reclaim the reward and keep the statement history"],
        ["TR-05", "Turn off eKYC", "Fall back to the manual form"],
        ["TR-06", "Creator has no KYC", "Campaign does not become ACTIVE"],
        ["TR-07", "Reject with no reason", "Do not move to REJECTED"],
        ["TR-08", "Redis fails", "The system still reads the database"],
        ["TR-09", "Send paymentMethodId", "API rejects it"],
        ["TR-10", "Settle a second time", "Do not issue a duplicate reward"],
      ],
    },
    blocks: [
      {
        heading: "Testing principle",
        bullets: [
          "Record the test date",
          "Record the commit / version",
          "Record the test environment",
          "Conclude PASS only after a real test run",
        ],
      },
      {
        heading: "P0 scope",
        bullets: ["Do not put Web3, a chatbot, or PayPal in the P0 scope."],
      },
    ],
  },
  {
    kicker: "Slide 64",
    title: "DATABASE SERVER & WEB SERVER",
    blocks: [
      {
        heading: "Database Server",
        bullets: ["Microsoft SQL Server"],
      },
      {
        heading: "Microsoft SQL Server",
        bullets: [
          "Users",
          "KYC",
          "Campaigns",
          "Pledges",
          "Invoices",
          "Certificates",
          "Presentation",
          "Connection variable:",
          "DATABASE_URL",
        ],
      },
      {
        heading: "Supporting data services",
        bullets: [
          "Redis",
          "→ Cache campaigns and statistics",
          "→ TTL 300 seconds",
          "→ If Redis fails, reads still come from the database",
        ],
      },
      {
        heading: "Web Server",
        bullets: ["Vercel"],
      },
      {
        heading: "Vercel",
        bullets: [
          "Next.js App Router",
          "Deploy the web app",
          "Checkout using the BANK_ESCROW model",
          "Escrow checkout page",
        ],
      },
      {
        heading: "Deploy process",
        bullets: ["Push main → Build → Prisma Generate → Migrate → Smoke Test"],
      },
      {
        heading: "Smoke Test",
        bullets: [
          "Guest supports without a reward using Gmail",
          "Backer orders a reward after signing in",
          "A campaign is rejected with a complete reason",
        ],
      },
      {
        heading: "Security principle",
        bullets: [
          "Do not commit .env",
          "The database schema must match the deploy environment",
          "Do not use a placeholder schema",
        ],
      },
      {
        heading: "Overall",
        bullets: ["Web App → API / Business Logic → SQL Server + Redis → Escrow account"],
      },
    ],
  },
  {
    kicker: "Slide 65",
    title: "SRS: SCOPE READ FROM THE CODE",
    body: "The technical spec lives on these slides. Do not create a separate .md file.",
    table: {
      headers: ["Code", "Module", "Code source", "Status"],
      rows: [
        ["SRS-01", "Authentication and permissions", "auth.ts · permissions-catalog.ts", "In place"],
        ["SRS-02", "Catalog", "taxonomy.ts · /api/taxonomy", "View and assign are in place"],
        ["SRS-03", "Fundraising tasks", "campaign-lifecycle.ts · create-pledge.ts", "In place"],
        ["SRS-04", "Reports and dashboard", "/api/stats · /dashboard/admin/analytics", "Figures are in place"],
        ["SRS-05", "System settings", "platform-settings.ts", "In place"],
      ],
    },
    note: "Reports use the platform's SQL Server schema.",
  },
  {
    kicker: "Slide 66",
    title: "SRS-01 AUTHENTICATION AND BIT FIELD",
    cards: [
      { title: "Log in", body: "NextAuth, session strategy jwt. The token keeps id, role, status, and isAdmin. A BANNED user cannot create a pledge." },
      { title: "User", body: "Five types: Guest, Backer, Creator, Creator Pro, Admin. Admin or isAdmin can open the management pages." },
      { title: "Bit field", body: "Each permission is one bit, 0 through 17. The mask is stored in platform_settings.role_permissions. hasBit checks it. Admin locks the admin.panel bit." },
    ],
  },
  {
    kicker: "Slide 67",
    title: "SRS-02 CATALOG",
    table: {
      headers: ["Task", "Design", "Current code"],
      rows: [
        ["View", "10 main categories and tag groups", "GET /api/taxonomy"],
        ["Assign", "A campaign stores category and tags", "taxonomy-write.ts"],
        ["Add", "Admin adds a category", "No write API yet"],
        ["Edit", "Admin edits a label without breaking old tags", "Data currently lives in taxonomy.ts"],
      ],
    },
    note: "Filters must match the category label exactly.",
  },
  {
    kicker: "Slide 68",
    title: "SRS-03 FUNDRAISING TASKS",
    body: "Core business of Tử Tế Fund, not a generic module.",
    cards: [
      { title: "Campaign", body: "Create a DRAFT, submit for review, then ACTIVE or REJECTED with a reason. One campaign can include support and rewards." },
      { title: "Pledge", body: "A guest supports with Gmail. A backer orders a reward after signing in. PENDING does not add money yet." },
      { title: "Reconciliation", body: "Settle once. Reward fee 8%. Donation 0%. TT-UH, INV-, or a reward is issued only after SUCCESS." },
    ],
  },
  {
    kicker: "Slide 69",
    title: "SRS-04 DASHBOARD AND CHARTS",
    table: {
      headers: ["Block", "Data", "Form"],
      rows: [
        ["Summary cards", "SUCCESS money, ACTIVE campaigns, backers", "Large numbers, cached 300 seconds"],
        ["Daily bars", "SUCCESS pledges by createdAt", "Bar chart"],
        ["Campaign line", "ACTIVE and SUCCESS by week", "Line chart"],
        ["Top 10", "Campaigns by amount, backers by order count", "Table"],
      ],
    },
    note: "The /dashboard/admin/analytics screen already has cards and a top 10. Time-series charts are the design on the same pledges source.",
  },
  {
    kicker: "Slide 70",
    title: "SRS-05 SYSTEM SETTINGS",
    cards: [
      { title: "Settings", body: "platform_settings stores ekyc_enabled and ga4_measurement_id. Turning eKYC off uses the manual form." },
      { title: "Permissions", body: "role_permissions is a bit mask. Admins edit it at /dashboard/admin/permissions." },
      { title: "Reporting base", body: "Reports use the platform's SQL Server schema, file prisma/schema.sqlserver.prisma." },
    ],
  },
];
