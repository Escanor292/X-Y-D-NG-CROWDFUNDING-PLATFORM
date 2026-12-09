import type { PresentationSlide } from "@/lib/admin-presentation-types";

export const BUSINESS_SLIDES_B: PresentationSlide[] = [
{
      kicker: "Hold funds and refunds",
      title: "All-or-Nothing and Keep-It-All",
      body: "Money does not reach the creator at checkout. Rewards are released order by order — one person who has not received their goods does not freeze the whole campaign. Each order is released only after the campaign has closed and that order has been fully received.",
      table: {
        headers: ["Model", "Donation (no reward)", "Reward (shipped / picked up)"],
        rows: [
          [
            "All-or-Nothing",
            "If the deadline passes without hitting the goal → refund everything. If the goal is hit → release after the campaign closes.",
            "The creator still confirms shipment or that pickup is ready even if the goal is missed. Miss the SLA (promised ship-by date) → refund that order. Fully received + campaign closed → release that order only.",
          ],
          [
            "Keep-It-All",
            "Support is kept even if the goal is missed, and released after close. This is not a licensed fund; supporters do not receive a profit.",
            "Same per-order lock: the campaign has closed and the customer has fully received the goods. Miss the SLA (promised ship-by date) or not fully received → refund that order, regardless of the goal.",
          ],
        ],
      },
    },
{
      kicker: "Reward goods flow",
      title: "Hold each order until close and full receipt",
      steps: [
        { n: "01", t: "Payment", d: "The screen offers a wallet, international cards, NAPAS, and VietQR. Money lands in an intermediary account, not with the creator." },
        { n: "02", t: "Reconcile and hold", d: "Confirm it was received. Issue a receipt. Hold each order. Do not release early." },
        { n: "03", t: "Ship or ready for pickup", d: "Meet the SLA (promised ship-by date). Hand off to a carrier, or open pickup at the shop. Miss the deadline → refund that order." },
        { n: "04", t: "Fully received", d: "Shipped goods: confirm in the Library, or 7 days with no complaint after successful delivery. Vouchers and products: once they are in the Library, the reward has been delivered — scanning at the shop only redeems the perk, and is not a release milestone." },
        { n: "05", t: "Close and release the order", d: "The campaign has ended and that order is fully received → release that order. Other orders that have not been received stay held." },
      ],
    },
{
      kicker: "Architecture",
      title: "Money flow: hold, reconcile, then pay out",
      body: "Backers do not pay the creator directly. Checkout shows four channels, but ONLINE orders are recorded as BANK_ESCROW and open a transfer page. The order book lives in Postgres; the money sits in an intermediary bank account until it is reconciled and then paid out or refunded. The 8% platform fee is deducted from the creator's payout (deducted from payout), not added on top of the backer's price (no mark-up).",
      steps: [
        { n: "01", t: "Checkout", d: "Create a PENDING pledge. Four channels on screen; the API does not accept a saved card or wallet. Transfer page for the intermediary account, with the order code in the transfer note." },
        { n: "02", t: "Reconcile the account", d: "When money hits the intermediary account, settlePledgeAsPaid → SUCCESS. Guest checkout: the TT-UH certificate is emailed only. Signed in: email it and save it to the Library. Reward: an INV- receipt and the reward in the Library." },
        { n: "03", t: "Hold (escrow)", d: "Money stays in the intermediary account. It does not go to the creator. The 8% fee is taken from the creator's payout — the backer pays the listed price." },
        { n: "04", t: "Deliver / receive", d: "Reward: PROCESSING → hand off to a carrier or pick up at the shop. A cron refunds the order if the SLA (promised ship-by date) is missed." },
        { n: "05", t: "Pay out or refund", d: "Donation: close the campaign under AoN (keep funds only if the goal is hit) / KiA (keep funds even if the goal is missed). Reward: each order, once closed and fully received." },
      ],
      table: {
        headers: ["Status", "Order book", "Money"],
        rows: [
          [
            "PENDING",
            "Created, waiting for the gateway to confirm.",
            "Not yet in the intermediary account.",
          ],
          [
            "SUCCESS — on hold",
            "Reconciled. Donation: certificate. Reward: receipt, fulfillment PROCESSING.",
            "Sitting in the intermediary account. Not yet paid out to the creator.",
          ],
          [
            "RELEASED",
            "The order qualifies: the campaign has closed and (for a Reward) the goods were fully received.",
            "Paid out to the creator's account, minus the platform fee.",
          ],
          [
            "REFUNDED",
            "AoN (All-or-Nothing — no reward, missed the goal); or the SLA (promised ship-by date) was missed; or a delivery complaint.",
            "Refunded to the backer. Not released to the creator.",
          ],
        ],
      },
    },
{
      kicker: "Documents & transactions",
      title: "One place to see what you supported or ordered",
      body: "A public Supporters tab on the campaign page. The statement is the creator's real Reconciliation report — the pledge ledger, history is not deleted, and red rows are reversals or refunds. The Library is where a signed-in account keeps documents and rewards. Guests only get email. Numbers on the samples illustrate the interface; they are not live operating figures.",
      cards: [
        {
          title: "Supporter",
          body: "Public tab on the campaign profile. Name, amount, and time. Can be anonymous. This is the community view — it does not replace the money statement.",
        },
        {
          title: "Statement — Reconciliation report",
          body: "The actual creator screen: total at close, actual total, reversed amount, and each SUCCESS / REFUNDED row. Export CSV. Calculated from the pledge ledger, without deleting historical transactions.",
        },
        {
          title: "Vault",
          body: "Signed-in accounts only: TT-UH certificates, tickets and rewards, orders waiting to be received, and receipts. Guests have no Library — the certificate is emailed.",
        },
        {
          title: "Look up a transaction",
          body: "Payment, refund, and payout status by code — no sign-in required if you have the code.",
        },
      ],
      figures: [
        {
          key: "nguoi-ung-ho",
          alt: "Supporters tab on the campaign page",
          caption: "The Supporters tab on the campaign page — the same BackerLink component the product uses.",
        },
        {
          key: "sao-ke-he-thong",
          alt: "Campaign reconciliation report",
          caption: "The creator's real Reconciliation report: pledge ledger, CSV export, red rows for reversals and refunds. Not a hand-drawn table.",
        },
        {
          key: "kho-do.jpg",
          alt: "Backer's Library",
          caption: "Library for a signed-in account: TT-UH certificate, reward tickets, and receipts. Guests cannot open this Library.",
        },
      ],
    },
{
      kicker: "Case",
      title: "Opening a franchised fried-chicken shop",
      body: "One campaign covers both Reward tickets (a discount voucher or a combo) and support with no goods (Donation). A ticket in the Library means the reward was received — funds are not held waiting for a scan at the shop. Numbers on the images illustrate the interface; they are not live operating figures.",
      blocks: [
        {
          heading: "1. Traditional launch only",
          headingTone: "rose",
          figures: [
            {
              key: "ga-ran-truyen-thong.jpg",
              alt: "A fried-chicken opening that only reaches people nearby",
              caption: "Customers who walk in that day. People passing by, or people who are busy, are lost. No way to know how much to stock.",
            },
          ],
          bullets: [
            "A small radius around the door.",
            "No way to know if day one will be enough, too much, or too little.",
            "Running extra days means extra prep cost.",
          ],
        },
        {
          heading: "2. Reward — voucher or product in the Library, released at close",
          headingTone: "emerald",
          figures: [
            {
              key: "ga-ran-nen-tang.jpg",
              alt: "Combo pre-order campaign on Tử Tế Fund",
              caption: "Campaign page: progress and a button to order a ticket or combo. Numbers on the image are illustrative.",
            },
            {
              key: "ve-uu-dai.jpg",
              alt: "Opening perk ticket in the Library",
              caption: "A ticket in the Library is a reward already received: a discount voucher or a special combo. Use it another day if you cannot make the opening. Scanning the QR at the shop only redeems the perk.",
            },
          ],
          bullets: [
            "Order a ticket, voucher, or combo → money is held until the campaign closes, and has not reached the shop yet.",
            "A ticket in the Library means the reward was delivered (a discount voucher or a special combo).",
            "When the campaign ends → funds are released. Scanning at the shop redeems the perk; it is not a hold milestone.",
          ],
        },
        {
          heading: "3. Donation — support without a ticket",
          headingTone: "navy",
          figures: [
            {
              key: "ban-do-quy-mo.jpg",
              alt: "Traditional radius compared with pre-order reach",
              caption: "Scale illustration: people around the shop versus people already tied to the campaign on the platform.",
            },
          ],
          cards: [
            {
              title: "Same campaign, the other door",
              body: "People far away, people who cannot eat it, people who only want to back the shop: support with no reward → a certificate. Do not turn that gift into a fake order.",
            },
            {
              title: "Two outputs, not mixed",
              body: "A voucher or product = a receipt plus a reward already issued digitally, released at close. Support = a certificate, released at close. Same shop profile, separate legal treatment.",
            },
          ],
        },
      ],
    },
{
      kicker: "Legal",
      title: "Pure Donation + Reward pre-order — an argument, not a license",
      paragraphs: [
        {
          lead: "What the transaction is",
          text: "A donation is a gift, with no financial return. A reward pre-order is a sale of goods that will exist later, on an e-commerce marketplace — it is not designed as a loan, a security, or a profit share.",
        },
        {
          lead: "P2P cap (peer-to-peer lending — Decree 94/2025)",
          text: "The project's argument: if these two tracks stay as they are, they are not the same thing as P2P lending (peer-to-peer lending), so the P2P debt cap (peer-to-peer lending) is not a \"passport\". This is not a regulator's conclusion. Holding money for many people still has to be designed carefully.",
        },
        {
          lead: "Reward",
          text: "The creator is the seller, and files tax and VAT invoices in their own capacity. The marketplace connects the parties; it is not the seller.",
        },
        {
          lead: "Donation",
          text: "A gift of property under the Civil Code: All-or-Nothing is a conditional gift (funds are kept only if the goal is hit); Keep-It-All is an unconditional gift after close. No capital contribution, no equity, no profit share. Decree 93 applies only once a charity is licensed — the platform does not call itself a fund.",
        },
        {
          lead: "How money moves today",
          text: "Four channels on screen, money into an intermediary bank account, reconciled with settlePledgeAsPaid. Details are on the Architecture slide. This is not a payment-intermediary service under a State Bank license — it is not registered as one and is not advertised as one.",
        },
      ],
    },
];
