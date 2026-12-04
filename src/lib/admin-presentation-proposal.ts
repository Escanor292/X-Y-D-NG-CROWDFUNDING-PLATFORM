import type { PresentationSlide } from "@/lib/admin-presentation-types";

/** 14-slide intro — about 4 minutes 30 seconds to 5 minutes. Continues right after the business section. */
export const PROPOSAL_SLIDES: PresentationSlide[] = [
  {
    variant: "hero",
    kicker: "Vision",
    title: "Tu Te Fund",
    titleAccent: "Idea – Community – Market – Resources",
    body: "Help an idea go from validation to commercialization, while building community and brand all along the way.",
    lanes: [
      {
        title: "One connected loop",
        tone: "emerald",
        steps: ["Idea", "Community", "Market", "Business"],
      },
    ],
    cards: [
      { title: "Validate", body: "Measure demand before a large investment.", tone: "emerald" },
      { title: "Raise", body: "Fundraise without rewards.", tone: "emerald" },
      { title: "Pre-order", body: "Orders before production.", tone: "emerald" },
      { title: "Sales", body: "Keep selling once the product exists." },
      { title: "Community", body: "Blog, chat, discussion, and follows." },
      { title: "Brand", body: "Profile and development history." },
    ],
    bullets: [
      "From an idea to a community.",
      "From a community to a market.",
      "From a market to a business.",
    ],
  },
  {
    kicker: "Gap",
    title: "Why can a good idea still fail?",
    lanes: [
      {
        title: "The usual process",
        tone: "rose",
        steps: ["Idea", "Research", "Find capital", "Production", "Find customers"],
      },
      {
        title: "The result",
        tone: "rose",
        steps: ["Money spent", "Time spent", "No early feedback", "Production beyond demand"],
      },
    ],
    note: "The market is usually asked too late. Idea → Production → Inventory → Does anyone need this?",
  },
  {
    kicker: "Opportunity",
    title: "Why wait until the product is finished?",
    lanes: [
      {
        title: "Traditional",
        tone: "rose",
        steps: ["Idea", "Research", "Production", "Find customers"],
      },
      {
        title: "Tu Te Fund",
        tone: "emerald",
        steps: ["Idea", "Community", "Validate", "Raise / Pre-order", "Production", "Market"],
      },
    ],
    note: "Bring the community and the market in earlier. Validate demand before a large investment — that is the core problem this project solves.",
  },
  {
    kicker: "Hybrid model",
    title: "What is Tu Te Fund?",
    body: "One platform that connects the whole journey.",
    steps: [
      { n: "01", t: "Idea", d: "Bring the problem and the solution to the community." },
      { n: "02", t: "Validate", d: "Collect feedback and measure interest." },
      { n: "03", t: "Resources", d: "Fundraise or take pre-orders." },
      { n: "04", t: "Commercialize", d: "Produce and sell the product." },
      { n: "05", t: "Grow", d: "Build community and brand for the long term." },
    ],
    note: "Not only help a project raise resources, but take it from idea to market.",
  },
  {
    kicker: "Hybrid model",
    title: "One platform — three ways to reach the market",
    cards: [
      {
        title: "01 · Fundraising without rewards",
        body: "The community supports the project. A fit for social, community, charitable, and creative ideas. Measures trust and willingness to back it.",
        tone: "emerald",
      },
      {
        title: "02 · Pre-order",
        body: "Customers order before mass production. A fit for startups, creative teams, household businesses, and new products. Measures market demand.",
        tone: "emerald",
      },
      {
        title: "03 · Sell ready-made products",
        body: "Finished products sold directly. Includes physical and non-physical / digital products. Run the business and build the brand.",
        tone: "emerald",
      },
    ],
    note: "Validate → Produce → Sell → Grow",
  },
  {
    kicker: "Retention",
    title: "Not just a transaction. Also a relationship.",
    cards: [
      { title: "Blog", body: "Knowledge · Stories" },
      { title: "Chat", body: "Talk directly" },
      { title: "Comments / Discussion", body: "Input · Feedback" },
      { title: "Follow / Share", body: "Spread the word · Stay with it" },
      { title: "Notifications", body: "Journey updates" },
    ],
    lanes: [
      {
        title: "Brand",
        tone: "navy",
        steps: ["Profile", "Brand", "Products", "Project", "Campaign", "Customer", "History"],
      },
    ],
    note: "A campaign ending does not mean the relationship ends. These community features are live now, not just a roadmap item.",
  },
  {
    kicker: "Hybrid model",
    title: "From idea to revenue",
    lanes: [
      {
        title: "A continuous lifecycle",
        tone: "emerald",
        steps: [
          "Idea",
          "Community",
          "Validate",
          "Fundraise / Pre-order",
          "Research and production",
          "Sales",
          "Revenue",
          "Reinvest",
          "New idea",
        ],
      },
    ],
    blocks: [
      {
        heading: "Before",
        headingTone: "rose",
        bullets: ["Produce first → find customers later"],
      },
      {
        heading: "After",
        headingTone: "emerald",
        bullets: ["Validate demand → Raise / Pre-order → Produce → Sell"],
      },
    ],
    note: "From a short campaign to a continuous cycle of growth.",
  },
  {
    kicker: "Target customers",
    title: "Who is Tu Te Fund for?",
    cards: [
      { title: "Individuals with an idea", body: "Introduce · Validate · Get feedback", tone: "emerald" },
      { title: "Creative teams", body: "Build community · Build brand · Sell products", tone: "emerald" },
      { title: "Early-stage startups", body: "Validate · Raise · Find customers · Commercialize", tone: "emerald" },
      { title: "Younger users", body: "Discover · Give feedback · Pre-order · Buy · Stay with it" },
    ],
    lanes: [
      {
        title: "Expansion stage",
        tone: "navy",
        steps: ["Household business", "Small business", "Growing brand"],
      },
    ],
    note: "Start with the right community, then expand as the platform matures.",
  },
  {
    kicker: "Gap",
    title: "Not just fundraising. Not just selling. Not just community.",
    body: "Tu Te Fund connects all three.",
    lanes: [
      {
        title: "One journey",
        tone: "emerald",
        steps: [
          "Crowdfunding — Raise resources",
          "Pre-order — Validate demand",
          "Marketplace — Sell ready-made products",
          "Community — Interact and stay with it",
          "Brand Profile — Brand and history",
        ],
      },
    ],
    note: "One platform — one journey from idea to commercialization.",
  },
  {
    kicker: "Retention",
    title: "What does Tu Te Fund solve?",
    steps: [
      { n: "01", t: "Early validation", d: "Know the level of interest before a large investment." },
      { n: "02", t: "Lower risk", d: "Avoid producing more than people want." },
      { n: "03", t: "Reach customers", d: "Build a customer base from the very beginning." },
      { n: "04", t: "Build the brand", d: "Accumulate a profile, reputation, and development history." },
      { n: "05", t: "Keep selling", d: "After the campaign, the product can still be sold on the same platform." },
    ],
    note: "From an idea → a project → a product → a brand.",
  },
  {
    kicker: "Business model",
    title: "How does Tu Te Fund make money?",
    cards: [
      {
        title: "Core",
        body: "A fee on successful transactions. Fundraising · Pre-orders · Sales.",
        tone: "emerald",
      },
      {
        title: "Expansion",
        body: "Add-on services. Advanced tools · Data analysis · Communications.",
      },
      {
        title: "Long-term",
        body: "Brand packages · Promotion · Partner introductions.",
      },
    ],
    blocks: [
      {
        heading: "Starting infrastructure",
        headingTone: "navy",
        bullets: [
          "VPS · Domain · DNS/CDN/SSL. Lean infrastructure that scales as the audience grows.",
          "Low fixed costs.",
          "Variable cost per transaction: payments, KYC, storage, email/SMS, security.",
        ],
      },
    ],
    note: "Keep fixed costs lean — let costs grow with usage.",
  },
  {
    kicker: "Opportunity",
    title: "Value does not stop at a single transaction",
    lanes: [
      {
        title: "Creator",
        tone: "emerald",
        steps: ["Validate early", "Lower risk", "Improve the odds of commercialization"],
      },
      {
        title: "Community",
        tone: "navy",
        steps: ["Explore", "Feedback", "Walk with"],
      },
    ],
    cards: [
      { title: "Encourage startups", body: "Lower the barrier to putting an idea into practice." },
      { title: "Support commercialization", body: "Connect ideas with demand and the market." },
      { title: "Use resources well", body: "Validate before investing at scale." },
      {
        title: "Connect the ecosystem",
        body: "Idea ↔ Community ↔ Market ↔ Resources ↔ Experts ↔ Partners",
        tone: "emerald",
      },
    ],
    note: "An idea can become a product. A product can become a business.",
  },
  {
    kicker: "Future company",
    title: "Where is the project now?",
    cards: [
      {
        title: "Stage 1 · Shipped",
        body: "Core platform. Accounts, profiles, projects, campaigns, fundraising, pre-orders, sales, orders, payments, and admin.",
        tone: "emerald",
      },
      {
        title: "Stage 2 · Shipped",
        body: "Community ecosystem. Blog, chat, comments, discussion, follows, sharing, notifications, brand profiles, and journey history.",
        tone: "emerald",
      },
      {
        title: "Stage 3 · Direction",
        body: "Startup support. Experts, partners, finance, legal, marketing, and technology.",
      },
      {
        title: "Stage 4 · Vision",
        body: "Startup ↔ Community ↔ Customers. Experts ↔ Investors ↔ Partners.",
      },
    ],
    note: "Next focus: grow users, refine the model, and expand the market. From the platform already built → community → ecosystem.",
  },
  {
    variant: "close",
    kicker: "Vision",
    title: "How far can an idea go?",
    titleAccent: "Tu Te Fund",
    lanes: [
      {
        title: "The loop",
        tone: "emerald",
        steps: [
          "Idea",
          "Community",
          "Feedback",
          "Validate",
          "Resources",
          "Products",
          "Market",
          "Revenue",
          "Reinvest",
          "New idea",
        ],
      },
    ],
    bullets: [
      "You do not have to wait for a finished product to find customers.",
      "Start with an idea. Find a community. Listen to the market. Connect resources.",
      "Turn the idea into real value, one step at a time.",
      "From an idea to a community. From a community to a market. From a market to a business.",
    ],
    note: "Validate ideas · Raise resources · Pre-order · Sell · Build the brand · Grow the community",
  },
];
