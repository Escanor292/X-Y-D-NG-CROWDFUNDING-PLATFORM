import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const ACADEMIC_SLIDES_4: PresentationSlide[] = [
  {
    kicker: "Slide 38",
    title: "FUNCTION CARDS: USER STORY → SCREEN",
    body: "Each story maps to one screen or API.",
    table: {
      headers: ["User Story", "Function", "Screen / API", "Status"],
      rows: [
        ["US-G01", "View a public campaign", "/projects · API Campaign", "Shipped"],
        ["US-G02", "Create an account", "NextAuth · Role BACKER", "Shipped"],
        ["US-G03", "No-reward support", "Gmail · TT-UH", "Shipped"],
        ["US-G04", "Read the public blog", "/blog", "Shipped"],
        ["US-B01", "Support while signed in", "Pledge Form · Vault", "Shipped"],
        ["US-B02", "Order a reward", "Session · Vault", "Shipped"],
        ["US-B05", "Message the creator", "Thread · SQL Server", "Shipped"],
        ["US-B06", "Report a campaign", "Report", "Shipped"],
        ["US-C01", "Verify the creator", "/kyc", "Shipped"],
        ["US-C06", "Organization verification", "/kyc/to-chuc", "Shipped"],
        ["US-C05", "Update a campaign / blog", "/blog/my-posts", "Shipped"],
        ["US-C08", "Public profile", "Profile · Save draft / Publish", "Shipped"],
        ["US-A01", "Manage eKYC", "/dashboard/admin/system", "Shipped"],
        ["US-A02", "Settle a payment", "Admin · BANK_ESCROW", "Shipped"],
        ["US-A03", "Moderate content", "Admin Queue", "Shipped"],
        ["US-S03", "Cache data", "Redis · TTL 300 seconds", "Shipped"],
        ["US-C03", "Export an Excel statement", "Campaign report · Export Excel", "Shipped"],
        ["US-C07", "Duplicate a campaign", "Creator table · draft copy", "Shipped"],
      ],
    },
    note: "18 rows are live, including Excel export and duplicating a campaign into a draft.",
  },
  {
    kicker: "Slide 39",
    title: "LIVE SCREEN GROUPS",
    body: "Four groups of screens are live.",
    cards: [
      {
        title: "A. Accounts",
        body: "Sign up, log in, individual KYC, and organization KYB. A BANNED account cannot create a new pledge.",
      },
      {
        title: "B. Fundraising",
        body: "Project and Campaign DRAFT, reward tiers, AoN or KIA, submit PENDING_REVIEW, and update once VERIFIED.",
      },
      {
        title: "C. Money flow",
        body: "Wallet, international cards, NAPAS, and VietQR. BANK_ESCROW, tip, and COD when the tier allows it, then settle or refund per order.",
      },
      {
        title: "D. Moderation",
        body: "Queues for KYC, campaigns, and blog. Turn eKYC on or off. Violation reports. Audit log.",
      },
    ],
    note: "Checkout does not debit a linked wallet or card on its own. Money moves through the intermediary account and is confirmed only after reconciliation.",
  },
  {
    kicker: "Slide 40",
    title: "USER FLOW: 4 LANE",
    body: "Four lanes, the full picture.",
    lanes: [
      {
        title: "Guest / Backer",
        tone: "emerald",
        steps: ["Campaign", "Pledge", "Payment", "Settle", "Documents / Reward"],
      },
      {
        title: "Creator",
        tone: "navy",
        steps: ["KYC", "Campaign", "Moderation", "ACTIVE", "Delivery"],
      },
      {
        title: "Admin",
        tone: "rose",
        steps: ["Moderation", "Settle", "Audit Log"],
      },
      {
        title: "System",
        tone: "default",
        steps: ["PENDING", "Reconciliation", "SUCCESS", "Document"],
      },
    ],
    note: "PENDING does not add funds yet. SUCCESS is when the payment is recorded and benefits are granted. Refunds are handled per order.",
  },
  {
    kicker: "Slide 41",
    title: "GUEST / BACKER AND CREATOR / ADMIN FLOWS",
    body: "Each role, in more detail than the previous slide.",
    lanes: [
      {
        title: "Guest",
        tone: "emerald",
        steps: ["View ACTIVE campaign", "No-reward support", "Gmail", "TT-UH"],
      },
      {
        title: "Backer",
        tone: "emerald",
        steps: ["Log in", "Reward", "Tip", "Payment", "Vault"],
      },
      {
        title: "Creator",
        tone: "navy",
        steps: ["KYC / KYB", "Campaign DRAFT", "Submit for review", "Delivery"],
      },
      {
        title: "Admin",
        tone: "rose",
        steps: ["Review the profile", "Approve / Reject", "Settle", "Refund"],
      },
    ],
    blocks: [
      {
        heading: "Important rules",
        bullets: [
          "A campaign accepts payments only after it is ACTIVE",
          "A pledge is confirmed only after it is settled",
          "Admin does not settle from a backer's account",
        ],
      },
    ],
  },
  {
    kicker: "Slide 42",
    title: "SYSTEM FLOW: RECONCILIATION TO DOCUMENTS",
    blocks: [
      {
        heading: "1. Create the payment",
        bullets: [
          "Create Pledge",
          "→ Create a pledge in PENDING",
          "→ Method: BANK_ESCROW",
        ],
      },
      {
        heading: "2. Before confirmation",
        bullets: [
          "currentAmount has not increased yet",
          "TT-UH not issued yet",
          "INV- not issued yet",
          "No asset added to the Vault yet",
        ],
      },
      {
        heading: "3. Settle",
        bullets: [
          "settlePledgeAsPaid",
          "→ Move the payment to SUCCESS",
          "→ Credit the amount exactly once",
        ],
      },
      {
        heading: "4. Grant benefits",
        bullets: [
          "Donation",
          "TT-UH qua Gmail",
          "Signed-in users are also saved in the Vault",
          "Reward",
          "INV-",
          "Digital rewards are delivered to /purchases",
          "Physical rewards continue to delivery",
        ],
      },
      {
        heading: "5. Payout or refund",
        bullets: [
          "Eligible → pay the creator, minus the reward fee",
          "Past the SLA → refund that order",
          "Refund → revoke rewards already granted",
        ],
      },
      {
        heading: "Data controls",
        bullets: [
          "Redis is used only as a cache.",
          "SQL Server stores chat data.",
          "The payment ledger is managed separately and does not depend on the cache or chat.",
        ],
      },
    ],
  },
];
