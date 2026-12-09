import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const BUSINESS_SLIDES_A: PresentationSlide[] = [
{
      variant: "hero",
      kicker: "Tử Tế Fund",
      title: "A hybrid crowdfunding platform",
      titleAccent: "Give and receive",
      body: "Where the journey starts: humanitarian fundraising, product preorders, and a place to keep project records.",
      cards: [
        {
          title: "Give (Donation)",
          body: "Support a humanitarian cause. Supporters do not receive a large financial or material benefit in return. Output: a donation certificate. Funds are released after the campaign closes, under All-or-Nothing or Keep-It-All.",
          tone: "rose",
        },
        {
          title: "Receive (Reward)",
          body: "Samples, bundles, and preorders. Each order has a receipt. Refund if the shipping SLA is missed or the buyer does not receive the full order. Each order is paid out only after the campaign has closed and that order has been fully received.",
          tone: "emerald",
        },
      ],
    },
{
      kicker: "Opportunity",
      title: "Why crowdfunding — the market has already proven it",
      body: "This is not about educating a market from zero. Crowdfunding has already proven global demand. Vietnam is still an underused opportunity: foreign platforms stumble on payments and KYC, while local channels are either niche or donation-only. The opening is to cut a creator's startup cost as far as possible, speed up innovation, and move the economy — an idea reaches the market only after people have already ordered.",
      cards: [
        {
          title: "Global",
          body: "Reward plus Donation is estimated at about USD 1.5–2.0 billion a year. Adding peer-to-peer lending and equity crowdfunding pushes the scale past about USD 15 billion. Tử Tế Fund does not enter those last two segments.",
        },
        {
          title: "United States",
          body: "The largest market, about 40–45% of the world. Reward plus Donation alone is more than about USD 800 million a year. GoFundMe lives on optional tips; Kickstarter and Indiegogo live on fees from successful campaigns.",
        },
        {
          title: "Vietnam",
          body: "A fresh estimate is about USD 5–10 million a year, mostly informal projects or books and comics. Cashless payments (VietQR and wallets) are surging — the right moment to localize crowdfunding.",
        },
      ],
      blocks: [
        {
          heading: "Why foreign platforms do not fit people in Vietnam",
          bullets: [
            "Payments: they require Visa, Mastercard, Stripe, or PayPal. FX conversion runs 3–5%, plus a fee to withdraw to a Vietnamese bank.",
            "Identity: a passport, a US or European SSN, and a local address or account number — Vietnamese creators rarely clear personal or business KYC.",
            "Tax and anti-money-laundering: funds can be frozen. There is no document that Vietnamese accounting will accept for a tax explanation.",
            "Payouts lag 30–60 days after close. If a creator fails to ship, Vietnamese backers have almost no domestic way to complain.",
          ],
        },
        {
          heading: "Startup support policy — the gap that remains",
          bullets: [
            "The state is pushing projects from idea to market: Resolution 86/NQ-CP (the national strategy for innovative startups) and the National Innovative Startup Program for 2026–2035 (approved by the Ministry of Science and Technology on 15 Sep 2026).",
            "The ecosystem still lacks a local platform that proves demand and keeps preorder money safe — that is where Tử Tế Fund stands.",
            "Cut a creator's startup cost as far as possible: no fee to open a campaign, and no requirement to stock inventory before anyone orders.",
            "The same direction speeds innovation and the economy: ideas reach the market faster because demand is already proven, instead of burying capital in goods nobody has bought.",
            "It does not call itself a state fund, and it is not a vendor commissioned by the ministry. The target of 250–500 innovative startups commercializing research is not a marketplace KPI.",
          ],
        },
      ],
      bullets: [
        "Remove the payment, personal KYC, and tax barriers of Kickstarter and Indiegogo.",
        "Open the commercial niche (rewards and preorders) that charity apps do not cover.",
        "Per-order escrow and a shipping SLA that local platforms such as Comicola have not shipped.",
      ],
    },
{
      kicker: "Market",
      title: "Platform comparison — the world and Vietnam",
      body: "Same crowdfunding niche, different products and different ways to earn. Tử Tế Fund copies two revenue lines that already work: a Reward fee (Kickstarter/Comicola) and a Donation tip (GoFundMe) — plus per-order escrow and a four-channel domestic checkout, with money landing in an intermediary account.",
      table: {
        headers: ["Platform", "Product / niche", "How it makes money", "Scale (estimate)", "Strengths", "Weaknesses"],
        rows: [
          ["Kickstarter (US)", "Tech hardware, board and video games, indie film, design, books and artbooks. Sold in reward tiers: a digital thank-you, then Early Bird, then a deluxe exclusive add-on.", "All-or-Nothing: money is collected only at or above 100% of the goal. A 5% platform fee on funds successfully raised. Stripe takes 3–5% as the payment partner.", "Revenue about USD 40–50 million a year. Total raised above USD 8 billion.", "Global backers. The number-one brand. A standard reward model.", "Personal KYC plus Stripe is expensive. Funds are not held against a shipping SLA. About a 60% failure rate."],
          ["Indiegogo (US)", "Gadgets and smart home goods; personal projects and relief. InDemand keeps taking preorders after the campaign ends.", "The creator chooses All-or-Nothing or Keep-It-All. A 5% platform fee. InDemand adds about 5% on orders after the campaign. Paid banner and newsletter promotions.", "Revenue about USD 15–20 million a year. Total raised above USD 2 billion.", "More flexible than Kickstarter. Keep-It-All is available. There is a sales channel after the raise.", "Looser moderation, so a higher risk of failed delivery. Still stuck on foreign payment gateways."],
          ["GoFundMe (US)", "Does not sell products. Personal situations (medical bills, tuition, fires), nonprofit funds, and disaster relief.", "0% required fee for the creator. It lives on an optional 0–15%+ tip at checkout. Gateway fees of about 2.9% + USD 0.30 per transaction come out of the donation.", "Revenue above USD 100 million a year from tips. Total raised above USD 15 billion.", "A 0% charity fee builds trust. It spreads on social networks.", "Donation only — no rewards or preorders. Available in only some countries."],
          ["Patreon (US)", "Digital content and membership: unreleased video, long essays, podcasts, HD files, a Discord role, and recurring gifts (stickers, shirts).", "Monthly or yearly subscription. Commission is Lite 5% / Pro 8% / Premium 12% of monthly revenue. Plus gateway and payout fees.", "Revenue about USD 100 million+ a year. Company valuation above USD 4 billion.", "Recurring monthly income. Exclusive fans.", "It does not raise a one-off sum for production or commerce."],
          ["Campfire (Japan)", "Japanese culture: anime CDs and shows, manga, local food and drink, crafts, and indie games.", "About a 12% platform fee plus about 5% gateway fee, roughly 17% on success. Sells domestic media packages. Convenience-store payment (7-Eleven, Lawson).", "Revenue about USD 25 million a year. Total raised above USD 700 million.", "Fully localized. People in Japan can pay cash at a convenience store.", "Closed to the Japanese market. High fees."],
          ["Wadiz (Korea)", "An e-commerce preorder marketplace: cosmetics, fashion, home goods, and tech. The Partner branch is equity — Tử Tế Fund does not do that.", "A 7–15% fee by Basic / Value / Expert plan. Product inspection and legal fees before listing. A full marketing package (video, photo, PR, in-app ads).", "Revenue about USD 30 million a year. Number one in Korea.", "Strong preorders. Goods are inspected.", "Expensive for small creators. Hard to join without a Korean legal entity."],
          ["Comicola (Vietnam)", "Vietnamese culture: comics (Thỏ Bảy Màu, Bad Luck), board games (Sử Hộ Vương), indie records, and cultural goods.", "An 8–10% fundraising fee on success. It then acts as publisher and distributor: a 20–40% distribution discount off the cover price in bookstores or on e-commerce sites.", "A few billion VND a year. Several large projects.", "Understands Vietnamese fandom. Helps with publishing and physical distribution.", "A narrow arts niche. No escrow held against a shipping SLA. The technology is still basic."],
          ["MB Thien Nguyen (Vietnam)", "100% humanitarian: highland schools, heart surgery, village bridges, and disaster relief.", "0% platform fee. The indirect benefit for MB is demand deposits on a four-digit account, more MB Bank app users (realtime statements), and CSR plus brand.", "Platform revenue is 0 (nonprofit). Donations above 2,000 billion VND.", "Realtime statements, a transparent account, and community trust.", "100% give. No rewards, and no commercial startups."],
          ["Kindmate / GiveNow (Vietnam)", "NGOs, conservation, education, and community livelihoods.", "A technical operating fee of about 3–5% of donations (to keep the infrastructure running). Funding from international funds and corporate CSR.", "A few billion VND a year.", "Connects NGOs. Donation paperwork is clear.", "Weak media reach. No preorders or product sales."]
        ],
      },
      bullets: [
        "Three revenue patterns already exist: (1) a commercial Reward fee of 5–15% — Kickstarter, Indiegogo, Wadiz, Comicola; (2) 0% fee plus an optional tip — GoFundMe, above USD 100 million a year; (3) a 0% fee used to win demand deposits and users — MB Thien Nguyen.",
        "Tử Tế Fund combines them: an 8% fee on Rewards (like Comicola and Kickstarter) + 0% commission on donations and an optional tip on the Donation side (like GoFundMe) + escrow held against a shipping SLA and a domestic checkout (wallets, cards, NAPAS, VietQR), with money landing in an intermediary account — something foreign platforms cannot do in Vietnam.",
      ],
    },
{
      kicker: "Target customers",
      title: "Who uses it — creators and backers",
      body: "Two sides, two needs. Creators need a community and preorders to prove the market and cut startup cost. Backers need transparency when they give, and a refund lock when they receive.",
      cards: [
        {
          title: "Creator",
          body: "An individual or a business: a small trade, an F&B franchise, crafts, a course, a creative product. Startup cost is cut as far as possible: no fee to open a campaign, and no inventory before there are orders — they see how many people ordered, then they prepare. They need a community walking with them, not a one-off order on Shopee.",
        },
        {
          title: "Backer — Give",
          body: "A humanitarian gift, or support for a shop or project, with no goods in return. They need transparency and a TT-UH certificate to keep, and the donation must not be turned into a fake order.",
          tone: "rose",
        },
        {
          title: "Backer — Receive",
          body: "They want early access, a bundle, a ticket, or a preorder. They fear a failed shipment. They need funds held, a shipping SLA, and a refund if delivery is late or incomplete.",
          tone: "emerald",
        },
      ],
    },
{
      kicker: "Hybrid model",
      title: "Two paths, two kinds of documents",
      body: "One campaign can offer both a no-reward contribution and an order. The legal treatment and the paperwork stay separate — a donation is not mixed with a purchase.",
      cards: [
        {
          title: "Charity / Donation",
          body: "Give. No equity and no profit. After reconciliation: a TT-UH certificate. It is not a VAT invoice.",
          tone: "rose",
        },
        {
          title: "Thank-you reward",
          body: "A transaction with goods: in stock, pickup, or preorder. An internal INV- receipt. A VAT invoice, if one is needed, is issued by the creator as the seller.",
          tone: "emerald",
        },
      ],
      figures: [
        {
          key: "chung-nhan-tt-uh.jpg",
          alt: "Sample TT-UH donation certificate",
          caption: "A sample of the Donation certificate interface. Not a document issued for a real transaction.",
        },
        {
          key: "bien-lai-thanh-toan.jpg",
          alt: "Sample Reward payment receipt",
          caption: "A sample of the system INV- receipt. A reconciliation document, not a VAT invoice.",
        },
      ],
    },
];
