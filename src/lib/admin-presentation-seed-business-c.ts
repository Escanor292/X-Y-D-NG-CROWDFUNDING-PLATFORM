import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const BUSINESS_SLIDES_C: PresentationSlide[] = [
{
      kicker: "Information safety",
      title: "KYC (individual verification) / KYB (business verification) data security",
      body: "National ID cards, portraits, licenses, and account numbers are sensitive data. Collect only the minimum needed to identify someone. Do not sell them, and do not share them with third parties other than the eKYC (electronic identity) gateway and authorities when the law requires it.",
      cards: [
        {
          title: "Already running in the system",
          body: "eKYC (electronic identity): front and back of the national ID, a selfie, liveness (blocks static photos), and a face match (VNPT / FPT / sandbox). The national ID QR fills the form and does not query the Ministry of Public Security database. eKYB (business verification) looks up the tax ID via VietQR. Explicit consent under Law 91/2025/QH15 (Decree 356/2025/ND-CP) is collected before the photo. KYC images use private authenticated Cloudinary storage with short-lived signed URLs; PII lives on SQL Server with field-level AES-256-GCM encryption. HTTPS/TLS on Vercel/VPS. Admins review applications with audit logs.",
          tone: "emerald",
        },
        {
          title: "Security roadmap",
          body: "A dedicated bucket plus short-lived signed URLs for national ID photos (today they upload into a shared folder). Field-level AES-256 encryption for national ID numbers and account numbers (today plaintext in kyc_info). The payout account-holder name must match KYC (individual verification) 100% before disbursement. Access logs for sensitive records.",
          tone: "rose",
        },
      ],
      paragraphs: [
        {
          lead: "Principles",
          text: "Data minimization. Consent before collection. SQL Server disk encryption is provided by the host; traffic uses TLS. Do not claim per-field AES-256 if it is not implemented in code yet.",
        },
        {
          lead: "Identity match",
          text: "Liveness (blocks static photos and deepfakes). Face-match the selfie against the national ID. Payout: the creator's account-holder name must match the verified profile — this is a required design, not a UX option.",
        },
        {
          lead: "Compliance",
          text: "Designed under Law on Personal Data Protection No. 91/2025/QH15 and Decree 356/2025/ND-CP. The eKYC (electronic identity) wizard states that photos are used only for identification. Do not claim registration with the Ministry of Public Security.",
        },
      ],
    },
{
      kicker: "Risk",
      title: "Avoiding P2P (peer-to-peer lending) is not the end of the work — civil liability, tax, KYC (individual verification), KYB (business verification)",
      body: "The platform must register as an e-commerce marketplace with the Ministry of Industry and Trade. Failure to deliver is a high civil-liability risk. Treating donations as revenue is a tax risk.",
      table: {
        headers: ["Criterion", "Level", "Nature"],
        rows: [
          [
            "Financial cap (P2P — peer-to-peer lending)",
            "Low*",
            "If the product stays Donation plus Reward pre-order, it does not become a loan or a security in substance. *A model argument, not yet confirmed.",
          ],
          [
            "E-commerce operations",
            "Average",
            "Register the marketplace with the Ministry of Industry and Trade. Publish terms, refund and hold rules, and a pre-order warning.",
          ],
          [
            "Civil / consumer",
            "High",
            "The creator does not deliver. A marketplace that lacks warnings or controls can be pulled into joint disputes.",
          ],
          [
            "Tax",
            "Average",
            "Confusing donations with revenue. Individuals or businesses that regularly receive donations may be taxed.",
          ],
        ],
      },
      cards: [
        {
          title: "KYB (business verification) — project capability",
          body: "Genuine legal-entity papers can still fail: miscalculated costs, defective goods, a broken supply chain. Polished profiles (AI photos, borrowed profiles) plus a loose review create a risk of being accused of false advertising.",
        },
        {
          title: "KYC (individual verification) — money flow and impersonation",
          body: "Large gifts or pre-orders that do not match the bank account holder are a money-laundering risk. A deepfake that opens an account lets the impersonated person sue the marketplace. The fix: biometric reconciliation and matching the account-holder name to the documents — to block throwaway accounts.",
        },
      ],
    },
{
      kicker: "Business model",
      title: "Diversified revenue streams",
      body: "Do not depend on a single source of income. Rewards take a marketplace service fee. Donations do not take a cut of the gift — the platform earns an optional tip chosen at checkout. Legal and tax packages are a roadmap, in partnership with third parties. For creators: keep startup costs as low as possible — no fee to open a campaign, and no requirement to stock goods before there is an order. The 8% fee is deducted from the payout only when an order succeeds.",
      table: {
        headers: ["Revenue stream", "Who pays", "Mechanism", "Nature"],
        rows: [
          [
            "Commerce fee (Reward)",
            "Creator",
            "An 8% fee is deducted from the payout when the campaign succeeds and the order is complete. Backers pay the listed price. No fee to open a campaign.",
            "E-commerce marketplace and escrow (held funds) service fee. No markup on the backer's price.",
          ],
          [
            "Optional tip (Donation)",
            "Backer — Give",
            "100% of the original gift goes to the project. At checkout the backer chooses 0% or a tip (often 0–15%+). The tip does not count toward the campaign goal.",
            "The tip belongs to the platform. It is not a cut of charitable money. It is already on the support form.",
          ],
          [
            "Support packages — roadmap",
            "Creator / business",
            "VAS (value-added services): legal advice, tax filing, household-business or company registration, and packaging a fundraising dossier.",
            "B2B2C (marketplace – partner – user): partner with lawyers and accountants and share revenue. Do not claim a consulting license the platform does not have.",
          ],
        ],
      },
    },
{
      kicker: "Retention",
      title: "A two-sided ecosystem — not a one-time use",
      body: "Do not let people leave after a single campaign. Creators keep their customer list and operating tools. Backers get a place to verify, a good pre-order price, and funds held in escrow. The roadmap lines up with the 2026–2035 National Program: CRM, dossier packaging, and a first customer set — not a ministry purchase order.",
      cards: [
        {
          title: "Creator — a launchpad for a new venture",
          body: "Keep startup costs as low as possible for creators: no fee to open a campaign, and no need to hold inventory before there is an order — they know how many people ordered before they prepare. CRM (customer relationship management): backer history and messages, without posts disappearing the way they do on social networks. Package the project dossier and the first customer set. A feed and sales after the fundraise. Track project income and expenses. Connecting third-party legal and tax advice is a roadmap — meeting policy, not over-promising that a ministry has already ordered it.",
          tone: "emerald",
        },
        {
          title: "Backer — a safe stop",
          body: "eKYC (electronic identity) / eKYB (business verification) and campaign review. Public discussion, a supporter wall, and progress updates. Discounted pre-orders. Escrow (held funds) and refunds when the ship-by SLA is missed or an All-or-Nothing goal is missed.",
          tone: "rose",
        },
      ],
      bullets: [
        "Keep startup costs as low as possible for creators: the marketplace fee is charged only when a payout succeeds, not up front to open a shop or a workshop.",
        "Moat: backer data and income-and-expense tools that Facebook and Shopee do not have — creators do not leave the platform after the first fundraise.",
        "Both sides stay: creators manage the community; backers come back for a transparent profile and a pre-order price.",
        "Do not fight the big marketplaces — use social networks to tell the story, then bring people to the profile on Tử Tế Fund.",
      ],
    },
{
      variant: "close",
      title: "One platform to start with integrity",
      body: "A place that turns an idea on paper into a real project. When you give, you get a document, with no hidden cut. When you receive, you get the goods, and the money is held until the right condition. The marketplace lives on Reward fees, optional tips, and packaging services — it does not skim charitable money.",
      bullets: [
        "Launchpad: the first stop for someone starting a venture. Retention comes from CRM (customer management) and the profile, not a one-time payment gate.",
        "Keep startup costs as low as possible for creators: no fee to open a campaign, and no need to hold inventory before there is an order. The 8% fee is deducted only when a payout succeeds.",
        "Two tracks, two documents: Give (Donation) and Receive (Reward) stay separate — do not mix a gift with a purchase, and do not turn a Reward into profit-sharing.",
        "0% cut on the gift; the tip is chosen by the backer. Reward: an 8% fee is deducted from the payout. Tickets and vouchers pay out when the campaign closes; shipped goods pay out when it closes and delivery is complete. Miss the ship-by SLA and the order is refunded.",
        "Compliance: do not treat the P2P (peer-to-peer lending) cap as a passport. E-commerce, tax, KYC/KYB (individual / business verification), and data safety still apply.",
        "Aligned with macro policy (the 2026–2035 National Startup Program): it matches the market-validation step. Do not claim to be a state fund or a unit commissioned by a ministry.",
      ],
    },
{
      kicker: "Appendix",
      title: "User flows — four roles",
      body: "Technical appendix, separate from the pitch narrative. Creators are individuals or businesses. Backers split into Give and Receive. Admins review. Each row is one person, and the steps run from top to bottom.",
      lanes: [
        {
          title: "Creator — individual or business",
          tone: "navy",
          steps: [
            "Sign up / sign in",
            "eKYC (electronic identity) or KYB (business verification, tax ID via VietQR)",
            "Create a campaign: Donation (give), Reward (receive), or both; choose AoN (All-or-Nothing — funds are kept only if the goal is met) / KiA (Keep-It-All — funds are kept even if the goal is missed)",
            "Receive support or orders — money is held and has not reached the creator's account yet",
            "Reward: hand off to a carrier or open in-person pickup within the SLA (promised ship-by time = promised date + 2 days)",
            "Pay out each order once the campaign has closed and the customer has received everything",
          ],
        },
        {
          title: "Backer — Give (Donation)",
          tone: "rose",
          steps: [
            "Open the campaign profile (possibly from social media)",
            "Support, without choosing a reward",
            "Pick a channel on screen, transfer to the intermediary account, and reconcile to SUCCESS",
            "Reconcile to SUCCESS. Guest: the TT-UH certificate is emailed. Signed in: email and the Vault",
            "Disburse when the campaign closes (AoN if the goal is met, or KiA)",
          ],
        },
        {
          title: "Backer — Receive (Reward / pre-order)",
          tone: "emerald",
          steps: [
            "Choose a combo, ticket, or pre-order",
            "Pay — funds are held per order (escrow)",
            "INV- receipt plus the voucher or product in the Vault",
            "Voucher or digital product: it is in the Vault, so the reward was received. Shipped goods: confirm, or 7 days with no complaint",
            "Voucher or digital product: disburse when the campaign closes. Shipped goods: closed plus fully received. Miss the SLA (promised ship-by time, physical goods) and the order is refunded",
          ],
        },
        {
          title: "Admin",
          steps: [
            "Review KYC (individual verification), campaigns, and moderation",
            "Watch the SLA (promised ship-by time), late refunds, and content locks",
            "Open the internal presentation (green button on the dashboard)",
          ],
        },
      ],
    },
{
      kicker: "Appendix",
      title: "Core schema — SQL Server",
      body: "Technical appendix. Do not draw all 50+ tables. Only the hybrid fundraising loop: person → campaign → order → document. Chat and blog live in Mongo or side tables, and do not enter escrow (held funds).",
      schema: [
        {
          title: "Identity",
          items: [
            "users (role, account number that receives the payout)",
            "kyc_info (national ID, selfie, ekycMeta, consentAt — Law 91/2025/QH15 consent)",
            "transaction_limits (transaction limits)",
          ],
        },
        {
          title: "Project profile",
          items: [
            "projects → campaigns",
            "campaigns.type Donation (give) | Reward (receive)",
            "campaigns.fundingModel AoN (keep only if the goal is met) | KiA (keep even if the goal is missed)",
            "rewards (delivery, SLA — promised ship-by time)",
          ],
        },
        {
          title: "Money flow / orders",
          items: [
            "pledges.status PENDING (waiting) → SUCCESS (held) → RELEASED (paid out) | REFUNDED (refunded)",
            "pledges.fulfillmentStatus, handedToCarrierAt (handed to the carrier), receivedAt (received)",
            "pledges.platformFee (marketplace fee ~8%)",
            "checkout_sessions, payment_methods",
          ],
        },
        {
          title: "Document",
          items: [
            "donation_certificates (TT-UH code — certificate of support)",
            "backer_invoices (INV- code — internal receipt)",
            "reward_digital_assets / Vault",
            "platform_invoices (marketplace-fee invoice)",
          ],
        },
      ],
    },
{
      kicker: "Appendix",
      title: "src/lib",
      body: "Technical appendix. The App Router lives in src/app. Below is the core library of the hybrid model. File names match the repo.",
      tree: [
        { path: "src/lib/payment/", note: "create a BANK_ESCROW order, four on-screen channels, transfer to the intermediary account, reconcile, refund" },
        { path: "src/lib/tax/", note: "TT-UH certificate (certificate of support), ledger, when pledges are SUCCESS" },
        { path: "src/lib/ekyc/", note: "electronic identity via VNPT/FPT, national ID QR, KYB (business verification) tax ID" },
        { path: "src/lib/campaign/", note: "create or edit a campaign, change the funding model" },
        { path: "src/lib/funding-model.ts", note: "AoN (keep only if the goal is met) / KiA (keep even if the goal is missed)" },
        { path: "src/lib/campaign-lifecycle.ts", note: "close the deadline, close the campaign" },
        { path: "src/lib/order-fulfillment.ts", note: "processing → ship / receive" },
        { path: "src/lib/ship-sla.ts", note: "SLA (promised ship-by time) = promised date + 2 days" },
        { path: "src/lib/money-buckets.ts", note: "hold / payout / refund buckets" },
        { path: "src/lib/digital-warehouse.ts", note: "backer Vault" },
        { path: "src/lib/prisma.ts · redis.ts", note: "SQL Server, cache Redis" },
      ],
    },
{
      variant: "pnl",
      kicker: "P&L",
      title: "Revenue and cost — tick to view",
      body: "Keep startup costs as low as possible for creators: no fee to open a campaign, and no requirement to hold inventory before there is an order. The 8% fee is deducted only when a payout succeeds. The table below is the marketplace's operating cost, not an amount the creator must pay up front. Tick revenue, one infrastructure line, and one operating line and the quarterly and annual table appears at the bottom.",
    },
];
