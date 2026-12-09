import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const ACADEMIC_SLIDES_1: PresentationSlide[] = [
  {
    kicker: "Slide 21",
    title: "ACADEMIC APPENDIX",
    body: "From a real-world problem to a system model",
    blocks: [
      {
        heading: "This appendix focuses on:",
        bullets: [
          "Context and participants",
          "Survey of comparable models",
          "How the system operates",
          "Actors and user stories",
          "Features and the screens that match them",
          "Use cases and acceptance criteria",
          "Data flows and processing workflows",
          "System design and the database",
        ],
      },
      {
        heading: "Goal",
        bullets: [
          "Turn the business problem into a system with clear processes, roles, data, and features.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 22",
    title: "WHO TAKES PART, AND WHAT IS STILL MISSING",
    body: "Participants in the system",
    blocks: [
      {
        heading: "GUEST / BACKER",
        bullets: [
          "Discover campaigns that are currently active.",
          "Support a project without receiving a reward.",
          "Pre-order a product or claim a reward.",
          "Track orders, documents, and benefits.",
        ],
      },
      {
        heading: "CREATOR",
        bullets: [
          "Verify an identity or organization details.",
          "Create and manage projects, campaigns, and rewards.",
          "Track transactions, progress, and reconciliation.",
          "Fulfill commitments to participants.",
        ],
      },
      {
        heading: "ADMIN",
        bullets: [
          "Review creators, campaigns, and content.",
          "Manage transactions, refunds, and reconciliation.",
          "Manage violations and the action history.",
        ],
      },
      {
        heading: "SYSTEM",
        bullets: [
          "Process transaction statuses.",
          "Manage data and access rights.",
          "Issue documents and benefits when conditions are met.",
          "Record the processing history.",
        ],
      },
      {
        heading: "The gap Tử Tế Fund aims to close",
        bullets: [
          "Combine no-reward fundraising and product pre-orders in the same campaign, while keeping the project's profile, transactions, and growth journey on one platform.",
        ],
      },
    ],
    note: "The actor content and operating model come from the system analysis section of the document.",
  },
  {
    kicker: "Slide 23",
    title: "SURVEY FRAMEWORK",
    body: "6 criteria for comparing similar platforms",
    table: {
      headers: ["Criterion", "What we examine"],
      rows: [
        ["1. Segment", "Which users and needs does the platform serve?"],
        ["2. Operating model", "Who creates a campaign, who takes part, and how is the money handled?"],
        ["3. Core features", "What core activities can users perform?"],
        ["4. Strengths", "Which points has the market already proven or used well?"],
        ["5. Limitations", "Which points still make things difficult for creators or users in Vietnam?"],
        ["6. Lesson to apply", "What can Tử Tế Fund learn or adapt?"],
      ],
    },
    blocks: [
      {
        heading: "Survey principles",
        bullets: [
          "Do not copy a model. Analyze it to find the gap, then choose the elements that fit Tử Tế Fund.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 24",
    title: "KICKSTARTER · INDIEGOGO · GOFUNDME",
    blocks: [
      {
        heading: "Kickstarter",
        bullets: [
          "Model: Reward, All-or-Nothing",
          "Strengths: A strong crowdfunding brand, an international backer community, and clear rewards.",
          "Limitations: Hard for Vietnamese creators to access because of verification requirements and international payment gateways.",
          "Lesson: Goal mechanics, rewards, and the backer community.",
        ],
      },
      {
        heading: "Indiegogo",
        bullets: [
          "Model: All-or-Nothing or Keep-It-All.",
          "Strengths: More flexible, and it can keep selling after the campaign.",
          "Limitations: Still depends on international payment systems.",
          "Lesson: Allow more than one way to raise funds and keep the journey going after the campaign.",
        ],
      },
      {
        heading: "GoFundMe",
        bullets: [
          "Model: Community fundraising, not focused on selling products.",
          "Strengths: Simple, and a good fit for support-style activity.",
          "Limitations: Does not combine rewards with commercial pre-orders.",
          "Lesson: Keep pure support clearly separate from purchase transactions.",
        ],
      },
      {
        heading: "Survey conclusion",
        bullets: [
          "Tử Tế Fund can inherit the mechanisms that fit, but payment, verification, and operations need to be localized for the Vietnam market.",
          "These comparison points are taken from the Kickstarter, Indiegogo, and GoFundMe survey in the document.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 25",
    title: "PATREON · CAMPFIRE · WADIZ",
    blocks: [
      {
        heading: "Patreon",
        bullets: [
          "Model: Members pay a recurring fee for digital content.",
          "Strengths: Recurring revenue and a community that stays.",
          "Limitations: Not focused on a one-time raise to develop a product.",
          "Lesson: Community value and the ability to retain users.",
        ],
      },
      {
        heading: "Campfire",
        bullets: [
          "Model: Domestic crowdfunding in Japan.",
          "Strengths: Localized experience and payment methods.",
          "Limitations: The market is mostly concentrated in Japan.",
          "Lesson: Tử Tế Fund should prioritize an experience and payments that fit users in Vietnam.",
        ],
      },
      {
        heading: "Wadiz",
        bullets: [
          "Model: Crowdfunding and commercial pre-orders.",
          "Strengths: Strong pre-orders and programs that support projects.",
          "Limitations: Cost and entry requirements can be high for small groups.",
          "Lesson: Focus on proving demand and on the commitment to deliver.",
        ],
      },
    ],
    note: "The matching survey content is in the Patreon, Campfire, and Wadiz research section.",
  },
  {
    kicker: "Slide 26",
    title: "COMICOLA · THIEN NGUYEN MB · GIVENOW",
    blocks: [
      {
        heading: "Comicola",
        bullets: [
          "Focus: Cultural content and products.",
          "Strengths: Understands the domestic market and a specialized community.",
          "Limitations: Scope is concentrated on a few product groups.",
          "Lesson: Localize the community and develop the reward system.",
        ],
      },
      {
        heading: "Thien Nguyen MB",
        bullets: [
          "Focus: Charity and humanitarian work.",
          "Strengths: Transparency and community trust.",
          "Limitations: Not focused on commerce or pre-orders.",
          "Lesson: Make the money trail transparent and keep a transaction history.",
        ],
      },
      {
        heading: "GiveNow",
        bullets: [
          "Focus: NGOs, education, conservation, and community activity.",
          "Strengths: Clear documents and a clear support flow.",
          "Limitations: Does not combine fundraising with commercial pre-orders.",
          "Lesson: Clearly separate support activity from commercial transactions.",
        ],
      },
      {
        heading: "Conclusion",
        bullets: [
          "The market already has many platforms that each serve a separate need. The gap Tử Tế Fund aims at is connecting those needs in one journey.",
          "These comparison points are taken from the Comicola, Thien Nguyen MB, and GiveNow survey.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 27",
    title: "MODEL COMPARISON",
    body: "Where does Tử Tế Fund inherit ideas, and where is it different?",
    table: {
      headers: ["Criterion", "International platforms", "Platforms in Vietnam", "Tử Tế Fund"],
      rows: [
        ["Payment", "Cards, PayPal, Stripe", "Bank transfer, banking apps", "Wallets, international cards, NAPAS, VietQR"],
        ["Verification", "Passport, international address", "Manual, or it depends on the platform", "Citizen ID / tax ID / business license"],
        ["Holding funds", "Usually by campaign", "Limited per-order mechanisms", "Designed to hold funds per transaction"],
        ["Document", "Platform receipt", "Bank statement or a separate certificate", "TT-UH for support, a receipt for reward transactions"],
        ["Keep selling", "Depends on the platform", "Present in some models", "Same brand profile"],
        ["Proving demand", "Goal / backers", "Depends on the platform", "Fundraising + pre-order"],
        ["Fee model", "Set by each platform", "Set by each platform", "Transaction fee by model"],
        ["Community", "Depends on the platform", "Depends on the platform", "Blog · Chat · Discussion · Follow"],
      ],
    },
    blocks: [
      {
        heading: "What is different",
        bullets: [
          "Tử Tế Fund aims at one continuous journey: Prove demand → Raise funds / Pre-order → Produce → Sell → Build the brand.",
          "This table is edited from the comparison of existing systems in the document.",
        ],
      },
    ],
  },
  {
    kicker: "Slide 28",
    title: "SYSTEM OVERVIEW",
    body: "8 steps of a campaign",
    steps: [
      { n: "01", t: "VERIFY", d: "The creator provides personal or organization information." },
      { n: "02", t: "CREATE CAMPAIGN", d: "Create a project and a campaign in DRAFT status." },
      { n: "03", t: "REVIEW", d: "An admin checks KYC and the campaign content." },
      { n: "04", t: "PUBLISH", d: "The campaign moves to ACTIVE and starts accepting support." },
      { n: "05", t: "TRANSACT", d: "A backer supports the campaign or orders a reward." },
      { n: "06", t: "RECONCILE", d: "The transaction is confirmed after the system reconciles it." },
      { n: "07", t: "FULFILL", d: "The creator produces, ships, or delivers the product." },
      { n: "08", t: "PAY OUT / REFUND", d: "If conditions are met → pay out. If they are not → refund under the rules." },
    ],
    blocks: [
      {
        heading: "Overall flow",
        bullets: [
          "Creator → Review → Campaign → Backer → Transaction → Reconciliation → Delivery → Payout / Refund",
        ],
      },
    ],
    note: "The 8-step model and processing statuses are taken from the system description in the document.",
  },
];
