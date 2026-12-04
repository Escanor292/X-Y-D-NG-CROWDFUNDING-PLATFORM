"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Calculator } from "lucide-react";

type Scenario = "early" | "optimistic";
type Infra = "current" | "cheap";
type Ops = "manual" | "hybrid";
type Unit = "dong" | "trieu" | "usd" | "pct" | "pct_gmv";

type LineDef = {
  id: string;
  name: string;
  note: string;
  unit: Unit;
  defaultOn: boolean;
  value: (s: Scenario) => number;
  side?: "opex" | "revenue";
};

type LineLive = { on: boolean; value: number };

const STORAGE_KEY = "ttf-pnl-checklist-v36";
const USD_DEFAULT = 26200;

function trieu(n: number) {
  const abs = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} billion`;
  }
  return `${sign}${abs.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} million`;
}

function lineUnitLabel(def: LineDef) {
  if (def.unit === "pct") return "%";
  if (def.unit === "pct_gmv") return "% of successful Reward GMV";
  if (def.unit === "usd") return "USD/month";
  if (def.unit === "dong") return "₫/month";
  if (def.side === "revenue") return "million/month";
  if (def.id.startsWith("rev.")) return "million/quarter";
  return "million/month";
}

function toTrieu(value: number, unit: Unit, usdRate: number) {
  if (unit === "dong") return value / 1_000_000;
  if (unit === "usd") return (value * usdRate) / 1_000_000;
  if (unit === "pct") return 0;
  return value;
}

function taxKind(def: LineDef): "labor" | "none" | "vn_gross10" | "vn_net10" | "fct5_5" | "fct_cloud" {
  if (
    def.id === "current.vercel" ||
    def.id === "current.cloudinary" ||
    def.id === "current.redis" ||
    def.id === "current.sentry" ||
    def.id === "tools.cf"
  ) {
    return "fct_cloud";
  }
  if (def.unit === "usd") return "fct5_5";
  if (
    def.id === "manual.kyc" ||
    def.id === "manual.cs" ||
    def.id === "hybrid.reviewer" ||
    def.id === "hybrid.cs" ||
    def.id.startsWith("founder")
  ) {
    return "labor";
  }
  if (
    def.id.startsWith("cheap.") ||
    def.id === "hybrid.ekyc" ||
    def.id === "manual.ekyc" ||
    def.id === "current.domain" ||
    def.id === "tools.sms" ||
    def.id === "tools.zalo"
  ) {
    return "vn_gross10";
  }
  if (def.unit === "pct" || def.unit === "pct_gmv" || def.side === "revenue" || def.id.startsWith("rev.")) {
    return "none";
  }
  return "vn_net10";
}

function isHostLine(def: LineDef) {
  return (
    def.id.startsWith("cheap.") ||
    def.id.startsWith("current.") ||
    def.id === "tools.cf"
  );
}

type TaxBucket = {
  net: number;
  inputVat: number;
  fctCit: number;
  vatHost: number;
  vatOther: number;
};

function applyTax(bucket: TaxBucket, def: LineDef, amountQ: number, creditVat: boolean, applyFct: boolean) {
  const kind = taxKind(def);
  const host = isHostLine(def);

  function addInput(vat: number) {
    bucket.inputVat += vat;
    if (host) bucket.vatHost += vat;
    else bucket.vatOther += vat;
  }

  if (!creditVat && !(applyFct && (kind === "fct5_5" || kind === "fct_cloud"))) {
    bucket.net += amountQ;
    return;
  }
  if (kind === "labor" || kind === "none") {
    bucket.net += amountQ;
    return;
  }
  if (kind === "vn_gross10") {
    if (creditVat) {
      bucket.net += amountQ / 1.1;
      addInput(amountQ - amountQ / 1.1);
    } else {
      bucket.net += amountQ;
    }
    return;
  }
  if (kind === "vn_net10") {
    bucket.net += amountQ;
    if (creditVat) addInput(amountQ * 0.1);
    return;
  }
  bucket.net += amountQ;
  if (!applyFct) return;
  if (kind === "fct_cloud") {
    bucket.fctCit += amountQ * 0.05;
    if (creditVat) addInput(amountQ * 0.1);
    return;
  }
  bucket.fctCit += amountQ * 0.05;
  if (creditVat) addInput(amountQ * 0.05);
}

function taxRate(netYear: number) {
  if (netYear <= 3_000) return 0.15;
  if (netYear <= 50_000) return 0.17;
  return 0.2;
}

const REVENUE_LINES: LineDef[] = [
  {
    id: "rev.gmvRewardQ",
    name: "Reward GMV / quarter",
    note: "Pre-order money flows through escrow. It is not marketplace revenue.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 8_000 : 1_200),
  },
  {
    id: "rev.gmvDonationQ",
    name: "Donation GMV / quarter",
    note: "Contribution. Platform fee must be 0%.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 4_000 : 300),
  },
  {
    id: "rev.refund",
    name: "Reward refund rate",
    note: "Returns / SLA delays.",
    unit: "pct",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 8 : 10),
  },
  {
    id: "rev.fee",
    name: "Reward platform fee",
    note: "Deducted from the payout, not added to the backer price.",
    unit: "pct",
    defaultOn: true,
    value: () => 8,
  },
  {
    id: "rev.tip",
    name: "Tip Donation",
    note: "Optional tip rate on pledged GMV.",
    unit: "pct",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 8 : 3),
  },
];

const CURRENT_LINES: LineDef[] = [
  {
    id: "current.vercel",
    name: "Vercel Pro",
    note: "20 USD/seat + 20 USD credit. Extra usage when traffic is high. Pro rates as of 9/2026.",
    unit: "usd",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 60 : 20),
  },
  {
    id: "current.cloudinary",
    name: "Cloudinary",
    note: "Free 25 credits. Plus 99 USD / 225 credits when KYC photos + media increase.",
    unit: "usd",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 99 : 15),
  },
  {
    id: "current.redis",
    name: "Redis (Upstash)",
    note: "Free 256MB. Fixed 10 USD for the 250MB plan.",
    unit: "usd",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 10 : 5),
  },
  {
    id: "current.sentry",
    name: "Sentry",
    note: "Developer is free the first year and can be 0. Team is 26 USD when there is a production error.",
    unit: "usd",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 26 : 8),
  },
  {
    id: "current.domain",
    name: "Domain + email",
    note: ".com/.vn + mailbox, spread across the months.",
    unit: "dong",
    defaultOn: true,
    value: () => 150_000,
  },
];

const CHEAP_LINES: LineDef[] = [
  {
    id: "cheap.vps1",
    name: "One Vietnam VPS (years 2–3)",
    note: "GenCloud / AZDIGI / Vinahost about 50,000–150,000 ₫: 1–2 vCPU, 1–4GB. App + Postgres + Redis on one machine.",
    unit: "dong",
    defaultOn: true,
    value: () => 90_000,
  },
  {
    id: "cheap.vps2",
    name: "Second VPS (separate DB)",
    note: "Only when year 3 splits the database. Off by default.",
    unit: "dong",
    defaultOn: false,
    value: () => 80_000,
  },
  {
    id: "cheap.backup",
    name: "Backup / snapshot",
    note: "Weekly snapshot. Already included in many low-cost plans.",
    unit: "dong",
    defaultOn: true,
    value: () => 20_000,
  },
  {
    id: "cheap.cdn",
    name: "Self-hosted image CDN",
    note: "Replaces Cloudinary. Local disk + nginx.",
    unit: "dong",
    defaultOn: false,
    value: () => 0,
  },
];

const MANUAL_LINES: LineDef[] = [
  {
    id: "manual.kyc",
    name: "Manual KYC reviewer",
    note: "Review the national ID and business license by hand. 0.5–1 FTE × ~12 million + 21.5% social insurance ≈ 14.6 million/FTE.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 14.6 : 7.3),
  },
  {
    id: "manual.cs",
    name: "Support / SLA / manual refunds",
    note: "Inbox, Zalo, tickets. 0.5–1 FTE.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 14.6 : 7.3),
  },
  {
    id: "manual.ekyc",
    name: "eKYC API",
    note: "Not used in version A. Turn on if you still buy the hardware kit.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0,
  },
];

const HYBRID_LINES: LineDef[] = [
  {
    id: "hybrid.ekyc",
    name: "VNPT eKYC",
    note: "Plan 1: 800,000 + VAT = 880,000 (1,000 requests). Plan 4: 8.8 million (10,000 requests). vnptai.io/ekyc.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 8.8 : 0.88),
  },
  {
    id: "hybrid.reviewer",
    name: "Reviewer for mismatched cases",
    note: "Machine failures / KYB. 0.2–0.4 FTE.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 5.84 : 2.92),
  },
  {
    id: "hybrid.cs",
    name: "Hybrid support — bot + person",
    note: "FAQ/auto status. Refund handler, SLA, disputes.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 7.3 : 4.38),
  },
  {
    id: "hybrid.bot",
    name: "Tool chatbot / helpdesk",
    note: "A light FAQ widget or ticket.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 0.5 : 0.2),
  },
];

const LEGAL_LINES: LineDef[] = [
  {
    id: "legal.ketoan",
    name: "Full-service tax accounting",
    note: "Startup plan 1.5–2.5 million/month (few invoices).",
    unit: "trieu",
    defaultOn: true,
    value: () => 1.5,
  },
  {
    id: "legal.cks",
    name: "Digital signature + e-invoice",
    note: "1-year plan ~1.1–1.3 million, spread monthly.",
    unit: "dong",
    defaultOn: true,
    value: () => 100_000,
  },
  {
    id: "legal.luat",
    name: "Regular lawyer Q&A",
    note: "Q&A option ~1 million/month. Drafting ToS is 8–20 million one-time, not amortized.",
    unit: "trieu",
    defaultOn: true,
    value: () => 1,
  },
];

const PARTNER_LINES: LineDef[] = [
  {
    id: "partner.rev.tnhh",
    name: "Revenue — LLC / household business + tax ID package",
    note: "The creator pays the marketplace. The marketplace works with partner legal and accounting. Year 1 may have 0 plans.",
    unit: "trieu",
    defaultOn: true,
    side: "revenue",
    value: (s) => (s === "optimistic" ? 4 : 1.5),
  },
  {
    id: "partner.rev.ketoan",
    name: "Revenue — first-year tax accounting package",
    note: "Tax filing, invoices, social insurance. Charged to the Creator, split with partners.",
    unit: "trieu",
    defaultOn: true,
    side: "revenue",
    value: (s) => (s === "optimistic" ? 3 : 1),
  },
  {
    id: "partner.rev.tos",
    name: "Revenue — ToS / campaign contract / refund policy package",
    note: "Draft fundraising terms, a delivery SLA, and refund rules.",
    unit: "trieu",
    defaultOn: true,
    side: "revenue",
    value: (s) => (s === "optimistic" ? 2 : 0.8),
  },
  {
    id: "partner.rev.kyb",
    name: "Revenue — KYB / e-commerce registration package for Creators",
    note: "Support plan for business verification & e-commerce registration.",
    unit: "trieu",
    defaultOn: true,
    side: "revenue",
    value: (s) => (s === "optimistic" ? 2 : 0.8),
  },
  {
    id: "partner.rev.workshop",
    name: "Revenue — legal / finance workshop for founders",
    note: "Shared class with a partner. The platform takes tickets or sponsorship.",
    unit: "trieu",
    defaultOn: false,
    side: "revenue",
    value: (s) => (s === "optimistic" ? 1.5 : 0.5),
  },
  {
    id: "partner.cost.chuyen",
    name: "Expense — partner lawyer / accountant fees",
    note: "Usually 60–70% of the package price. Edit to match the revenue-share agreement.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 7.5 : 2.5),
  },
  {
    id: "partner.cost.retainer",
    name: "Expense — expert hold retainer",
    note: "Fixed monthly fee, even with no plan. Turn off in year 1.",
    unit: "trieu",
    defaultOn: false,
    value: () => 2,
  },
  {
    id: "partner.cost.hoahong",
    name: "Expense — incubator / club / association commission",
    note: "Schools, incubators, and startup associations refer founders.",
    unit: "trieu",
    defaultOn: false,
    value: (s) => (s === "optimistic" ? 0.8 : 0.3),
  },
];

const PAY_LINES: LineDef[] = [
  {
    id: "pay.bank",
    name: "Intermediary account fee / account maintenance",
    note: "Business account fee and bank SMS. VietQR IBFT P2P is usually 0%.",
    unit: "trieu",
    defaultOn: true,
    value: () => 0.2,
  },
  {
    id: "pay.gateway",
    name: "Card / wallet gateway fee (if enabled)",
    note: "Off by default — VietQR bank transfer. Turn on to accept cards, Visa, or MoMo. 1.5–3% of successful GMV.",
    unit: "pct_gmv",
    defaultOn: false,
    value: () => 1.5,
  },
  {
    id: "pay.payout",
    name: "Creator payout fee (disbursement batch)",
    note: "Batch transfer when the campaign closes. Many banks waive same-bank fees.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0.15,
  },
];

const OFFICE_LINES: LineDef[] = [
  {
    id: "office.rent",
    name: "Coworking / home / office",
    note: "Year 1 remote = 0. Coworking in Biên Hòa / Ho Chi Minh City is about 1.5–4 million per seat.",
    unit: "trieu",
    defaultOn: false,
    value: () => 2.5,
  },
  {
    id: "office.net",
    name: "Internet + power at the workplace",
    note: "Include it only if it is separate from household costs.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0.4,
  },
  {
    id: "office.scan",
    name: "National ID scanner / document printing",
    note: "Equipment depreciation + paper and ink.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0.2,
  },
];

const INSURE_LINES: LineDef[] = [
  {
    id: "insure.cyber",
    name: "Data-breach / cyber insurance",
    note: "KYC/KYB stores national ID cards. An SME plan is about 0.5–2 million/month when spread over the year.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 1.5 : 0.5),
  },
  {
    id: "insure.pi",
    name: "Professional liability insurance",
    note: "Shipping / escrow disputes. Not required in year 1.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0.8,
  },
];

const TOOLS_LINES: LineDef[] = [
  {
    id: "tools.workspace",
    name: "Google Workspace / Microsoft 365",
    note: "Business Starter is about 7 USD/user. 1–2 users in year 1.",
    unit: "usd",
    defaultOn: true,
    value: () => 7,
  },
  {
    id: "tools.zalo",
    name: "Zalo OA / fanpage",
    note: "OA is free; paid plan for bulk ZNS.",
    unit: "trieu",
    defaultOn: false,
    value: () => 0.5,
  },
  {
    id: "tools.sms",
    name: "SMS OTP / email transactional",
    note: "Login OTP and order alerts. Vietnamese carriers charge about 200–400 ₫/SMS.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 1.2 : 0.2),
  },
  {
    id: "tools.cf",
    name: "Cloudflare (if separate from Vercel)",
    note: "Free covers year 1. Pro 20 USD when you need WAF/bot.",
    unit: "usd",
    defaultOn: false,
    value: () => 20,
  },
];

const GROW_LINES: LineDef[] = [
  {
    id: "grow.school",
    name: "School / contest / incubator partnerships",
    note: "Sponsor prizes, a booth, and mentors. In exchange for founder deal-flow.",
    unit: "trieu",
    defaultOn: false,
    value: (s) => (s === "optimistic" ? 3 : 1),
  },
  {
    id: "grow.event",
    name: "Creator community event",
    note: "Meetup, opening livestream.",
    unit: "trieu",
    defaultOn: false,
    value: (s) => (s === "optimistic" ? 2 : 0.5),
  },
  {
    id: "grow.pr",
    name: "PR / press / small KOLs",
    note: "Media article and KOL partnership costs.",
    unit: "trieu",
    defaultOn: false,
    value: (s) => (s === "optimistic" ? 3 : 1),
  },
];

const FOUNDER_LINES: LineDef[] = [
  {
    id: "founder.salary",
    name: "Minimum founder salary",
    note: "A student project can be 0. Operating P&L should still include it.",
    unit: "trieu",
    defaultOn: true,
    value: () => 15,
  },
];

const MARKETING_LINES: LineDef[] = [
  {
    id: "mkt.ads",
    name: "Content + ads",
    note: "Year 1 is organic plus small ads. The optimistic ceiling cannot be 0 VND.",
    unit: "trieu",
    defaultOn: true,
    value: (s) => (s === "optimistic" ? 20 : 8),
  },
];

const ALL_DEFS = [
  ...REVENUE_LINES,
  ...CURRENT_LINES,
  ...CHEAP_LINES,
  ...MANUAL_LINES,
  ...HYBRID_LINES,
  ...LEGAL_LINES,
  ...PARTNER_LINES,
  ...PAY_LINES,
  ...OFFICE_LINES,
  ...INSURE_LINES,
  ...TOOLS_LINES,
  ...GROW_LINES,
  ...FOUNDER_LINES,
  ...MARKETING_LINES,
];

function defaultsFor(s: Scenario): Record<string, LineLive> {
  const out: Record<string, LineLive> = {};
  for (const line of ALL_DEFS) {
    out[line.id] = { on: line.defaultOn, value: line.value(s) };
  }
  return out;
}

type OptKey =
  | "legal"
  | "partner"
  | "pay"
  | "office"
  | "insure"
  | "tools"
  | "grow"
  | "founder"
  | "marketing";

const OPT_OFF: Record<OptKey, boolean> = {
  legal: false,
  partner: false,
  pay: false,
  office: false,
  insure: false,
  tools: false,
  grow: false,
  founder: false,
  marketing: false,
};

type Persist = {
  scenario: Scenario;
  revenueOn: boolean;
  infra: Infra | null;
  ops: Ops | null;
  opt: Record<OptKey, boolean>;
  usdRate: number;
  lines: Record<string, LineLive>;
};

function loadPersist(): Persist | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Persist;
    return parsed;
  } catch {
    return null;
  }
}

export default function PresentationPnlChecklist() {
  const [scenario, setScenario] = useState<Scenario>("early");
  const [revenueOn, setRevenueOn] = useState(false);
  const [infra, setInfra] = useState<Infra | null>(null);
  const [ops, setOps] = useState<Ops | null>(null);
  const [opt, setOpt] = useState<Record<OptKey, boolean>>(OPT_OFF);
  const [usdRate, setUsdRate] = useState(USD_DEFAULT);
  const [creditVat, setCreditVat] = useState(true);
  const [applyFct, setApplyFct] = useState(true);
  const [lines, setLines] = useState<Record<string, LineLive>>(() => defaultsFor("early"));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = loadPersist();
    if (saved) {
      setScenario(saved.scenario);
      setRevenueOn(saved.revenueOn);
      setInfra(saved.infra);
      setOps(saved.ops);
      setOpt({ ...OPT_OFF, ...saved.opt });
      setUsdRate(saved.usdRate || USD_DEFAULT);
      setLines({ ...defaultsFor(saved.scenario), ...saved.lines });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: Persist = {
      scenario,
      revenueOn,
      infra,
      ops,
      opt,
      usdRate,
      lines,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [hydrated, scenario, revenueOn, infra, ops, opt, usdRate, lines]);

  const changeScenario = useCallback((next: Scenario) => {
    setScenario(next);
    setLines((prev) => {
      const fresh = defaultsFor(next);
      const merged: Record<string, LineLive> = {};
      for (const def of ALL_DEFS) {
        merged[def.id] = {
          on: prev[def.id]?.on ?? fresh[def.id].on,
          value: fresh[def.id].value,
        };
      }
      return merged;
    });
  }, []);

  function live(id: string, def: LineDef): LineLive {
    return lines[id] ?? { on: def.defaultOn, value: def.value(scenario) };
  }

  function patchLine(id: string, patch: Partial<LineLive>) {
    setLines((prev) => {
      const def = ALL_DEFS.find((d) => d.id === id);
      const cur = prev[id] ?? (def ? { on: def.defaultOn, value: def.value(scenario) } : { on: true, value: 0 });
      return { ...prev, [id]: { ...cur, ...patch } };
    });
  }

  function toggleOpt(key: OptKey) {
    setOpt((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const gmvRewardQ = live("rev.gmvRewardQ", REVENUE_LINES[0]).on
    ? live("rev.gmvRewardQ", REVENUE_LINES[0]).value
    : 0;
  const gmvDonationQ = live("rev.gmvDonationQ", REVENUE_LINES[1]).on
    ? live("rev.gmvDonationQ", REVENUE_LINES[1]).value
    : 0;
  const refundPct = live("rev.refund", REVENUE_LINES[2]).on
    ? live("rev.refund", REVENUE_LINES[2]).value
    : 0;
  const feePct = live("rev.fee", REVENUE_LINES[3]).on ? live("rev.fee", REVENUE_LINES[3]).value : 0;
  const tipPct = live("rev.tip", REVENUE_LINES[4]).on ? live("rev.tip", REVENUE_LINES[4]).value : 0;
  const gmvSuccessQ = gmvRewardQ * (1 - refundPct / 100);

  const rewardFeeGross = revenueOn ? gmvSuccessQ * (feePct / 100) : 0;
  const tipGross = revenueOn ? gmvDonationQ * (tipPct / 100) : 0;

  function groupRevQ(defs: LineDef[], parentOn: boolean) {
    if (!parentOn) return 0;
    return defs.reduce((acc, def) => {
      if (def.side !== "revenue") return acc;
      const row = live(def.id, def);
      if (!row.on) return acc;
      return acc + toTrieu(row.value, def.unit, usdRate) * 3;
    }, 0);
  }

  function addOpex(bucket: TaxBucket, defs: LineDef[], parentOn: boolean) {
    if (!parentOn) return;
    for (const def of defs) {
      if (def.side === "revenue") continue;
      const row = live(def.id, def);
      if (!row.on) continue;
      const amountQ =
        def.unit === "pct_gmv"
          ? gmvSuccessQ * (row.value / 100)
          : toTrieu(row.value, def.unit, usdRate) * 3;
      applyTax(bucket, def, amountQ, creditVat, applyFct);
    }
  }

  const partnerRevQ = groupRevQ(PARTNER_LINES, opt.partner);
  const coreGrossQ = rewardFeeGross + tipGross;
  const grossQ = coreGrossQ + partnerRevQ;
  const netQ = grossQ / 1.1;
  const outputVatQ = grossQ - netQ;

  const bucket: TaxBucket = { net: 0, inputVat: 0, fctCit: 0, vatHost: 0, vatOther: 0 };
  addOpex(bucket, CURRENT_LINES, infra === "current");
  addOpex(bucket, CHEAP_LINES, infra === "cheap");
  addOpex(bucket, MANUAL_LINES, ops === "manual");
  addOpex(bucket, HYBRID_LINES, ops === "hybrid");
  addOpex(bucket, LEGAL_LINES, opt.legal);
  addOpex(bucket, PARTNER_LINES, opt.partner);
  addOpex(bucket, PAY_LINES, opt.pay);
  addOpex(bucket, OFFICE_LINES, opt.office);
  addOpex(bucket, INSURE_LINES, opt.insure);
  addOpex(bucket, TOOLS_LINES, opt.tools);
  addOpex(bucket, GROW_LINES, opt.grow);
  addOpex(bucket, FOUNDER_LINES, opt.founder);
  addOpex(bucket, MARKETING_LINES, opt.marketing);

  const opexQ = bucket.net + bucket.fctCit;
  const opexY = opexQ * 4;
  const ebtQ = netQ - opexQ;
  const ebtY = netQ * 4 - opexY;
  const cit = taxRate(netQ * 4);
  const taxQ = ebtQ > 0 ? ebtQ * cit : 0;
  const taxY = ebtY > 0 ? ebtY * cit : 0;
  const patQ = ebtQ - taxQ;
  const patY = ebtY - taxY;
  const vatPayableQ = Math.max(0, outputVatQ - bucket.inputVat);
  const vatCarryQ = Math.max(0, bucket.inputVat - outputVatQ);
  const nsnnQ = taxQ + vatPayableQ;
  const cashAfterQ = patQ - vatPayableQ;

  const ready = revenueOn && infra !== null && ops !== null;

  function resetDefaults() {
    setLines(defaultsFor(scenario));
    setUsdRate(USD_DEFAULT);
  }

  const optHint = [
    opt.legal && "corporate legal",
    opt.partner && "startup profile",
    opt.pay && "payment",
    opt.office && "office",
    opt.insure && "insurance",
    opt.tools && "tools",
    opt.grow && "ecosystem",
    opt.founder && "founder salary",
    opt.marketing && "marketing",
  ]
    .filter(Boolean)
    .join(" · ");

  const pnlBox = (
    <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 bg-emerald-800 px-4 py-3 text-white">
        <Calculator size={16} />
        <span className="text-sm font-black">Revenue table — quarter and year</span>
      </div>
      <div className="flex flex-wrap gap-3 border-b border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-950">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="accent-emerald-700"
            checked={creditVat}
            onChange={() => setCreditVat((v) => !v)}
          />
          Deduct input VAT (Decree 181/2025)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="accent-emerald-700"
            checked={applyFct}
            onChange={() => setApplyFct((v) => !v)}
          />
          Foreign cloud/hosting FCT: 10% VAT + 5% CIT
        </label>
      </div>
      <div className="grid gap-px bg-gray-100 sm:grid-cols-2">
        <PnlCol
          label="One quarter"
          rows={[
            ["Reward campaign GMV", trieu(gmvRewardQ)],
            ["Reward campaign fee revenue", trieu(rewardFeeGross)],
            ["GMV Donation", trieu(gmvDonationQ)],
            ["Donation tip revenue", trieu(tipGross)],
            ["Revenue including VAT", trieu(grossQ)],
            ["Net revenue (output VAT excluded)", trieu(netQ)],
            ["Output VAT at 10% on platform fees", trieu(outputVatQ)],
            ["Input VAT for VPS / hosting / cloud", trieu(bucket.vatHost)],
            ["Input VAT for other VN services (eKYC, legal, office…)", trieu(bucket.vatOther)],
            ["Total input VAT — deductible this period", trieu(bucket.inputVat)],
            ["VAT payable = output − input", trieu(vatPayableQ)],
            ["VAT carried to the next period (if input is higher)", trieu(vatCarryQ)],
            ["Tax authority cash refund", "0 — already deducted from VAT due"],
            ["Net cost + foreign-contractor CIT", trieu(opexQ)],
            ["Of which: foreign-cloud FCT (CIT)", trieu(bucket.fctCit)],
            ["Profit before corporate income tax", trieu(ebtQ)],
            [`Corporate income tax ${(cit * 100).toFixed(0)}%`, trieu(taxQ)],
            ["Profit after corporate income tax", trieu(patQ)],
            ["State budget payment (CIT + VAT due)", trieu(nsnnQ)],
            ["Profit after tax − VAT payable", trieu(cashAfterQ)],
          ]}
          highlight={patQ}
        />
        <PnlCol
          label="One year (×4 quarters at the same amount)"
          rows={[
            ["Reward campaign GMV", trieu(gmvRewardQ * 4)],
            ["Reward campaign fee revenue", trieu(rewardFeeGross * 4)],
            ["GMV Donation", trieu(gmvDonationQ * 4)],
            ["Donation tip revenue", trieu(tipGross * 4)],
            ["Revenue including VAT", trieu(grossQ * 4)],
            ["Net revenue", trieu(netQ * 4)],
            ["Output VAT", trieu(outputVatQ * 4)],
            ["Input VAT for VPS / hosting / cloud", trieu(bucket.vatHost * 4)],
            ["Other input VAT", trieu(bucket.vatOther * 4)],
            ["Total input VAT", trieu(bucket.inputVat * 4)],
            ["VAT payable", trieu(vatPayableQ * 4)],
            ["Tax authority cash refund", "0 — already deducted from VAT due"],
            ["Net cost + foreign-contractor CIT", trieu(opexY)],
            ["Profit before corporate income tax", trieu(ebtY)],
            [`Corporate income tax ${(cit * 100).toFixed(0)}%`, trieu(taxY)],
            ["Profit after corporate income tax", trieu(patY)],
            ["State budget payment (CIT + VAT)", trieu(nsnnQ * 4)],
            ["Profit after tax − VAT payable", trieu(cashAfterQ * 4)],
          ]}
          highlight={patY}
        />
      </div>
      <p className="px-4 py-3 text-[11px] leading-relaxed text-gray-500">
        Buying a GenCloud/AZDIGI VPS, a domain, or VNPT eKYC: the price usually includes 10% VAT — 10/110 is deductible, which lowers
        VAT due without waiting for the tax office to wire cash. Foreign cloud (Vercel, Cloudinary): Official Letter 296/CT-CS
        (19 Jan 2026) and AWS from 1 Jul 2025 charge 10% VAT on cloud services; the model adds 10% VAT (deductible) + 5%
        contractor CIT (a cost). “Refund” here means offsetting output VAT in the same period. A cash refund applies only when excess input VAT is at least
        300 million and the case is an export or an investment project — a marketplace selling 10% services almost never qualifies. Invoices under 5
        million are still deductible even when paid in cash (Decree 181/2025). Turn off the deduction box to see figures before host VAT is deducted.
        {optHint ? ` Including: ${optHint}.` : ""} Exchange rate {usdRate.toLocaleString("vi-VN")} ₫/USD.
      </p>
    </div>
  );

  return (
    <div className="space-y-4 text-left">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={resetDefaults}
          className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1 text-[11px] font-black text-gray-600"
        >
          Restore defaults
        </button>
      </div>

      <Group
        checked={revenueOn}
        onToggle={() => setRevenueOn((v) => !v)}
        title="Revenue by quarter / year"
        required
        hint={revenueOn ? undefined : "Required"}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <Choice active={scenario === "early"} onClick={() => changeScenario("early")} label="Early — year 1" />
          <Choice
            active={scenario === "optimistic"}
            onClick={() => changeScenario("optimistic")}
            label="Optimistic — assumed ceiling"
          />
        </div>
        <p className="mb-3 text-sm text-gray-600">
          {scenario === "optimistic"
            ? "An assumed ceiling, not the amount already reached. Edit GMV / % to match your figures."
            : "Year 1: Reward GMV is about 400 million per month. Edit each cell if you have different figures."}
        </p>
        <LineList
          defs={REVENUE_LINES}
          lines={lines}
          scenario={scenario}
          onPatch={patchLine}
          usdRate={usdRate}
          gmvSuccessQ={gmvSuccessQ}
          gmvRewardQ={gmvRewardQ}
          gmvDonationQ={gmvDonationQ}
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 px-3 py-2">
            <div className="text-[11px] font-bold text-emerald-800">Reward campaign revenue</div>
            <div className="text-sm font-black text-slate-900">{trieu(rewardFeeGross)}/quarter</div>
            <div className="text-[11px] text-slate-600">{trieu(rewardFeeGross * 4)}/year · fee {feePct}% after refunds</div>
          </div>
          <div className="rounded-xl bg-sky-50 px-3 py-2">
            <div className="text-[11px] font-bold text-sky-800">Donation revenue</div>
            <div className="text-sm font-black text-slate-900">{trieu(tipGross)}/quarter</div>
            <div className="text-[11px] text-slate-600">{trieu(tipGross * 4)}/year · tip {tipPct}% of donations</div>
          </div>
          <div className="rounded-xl bg-slate-900 px-3 py-2 text-white">
            <div className="text-[11px] font-bold text-slate-300">Total platform revenue</div>
            <div className="text-sm font-black">{trieu(coreGrossQ)}/quarter</div>
            <div className="text-[11px] text-slate-300">{trieu(coreGrossQ * 4)}/year · incl. VAT, before costs</div>
          </div>
        </div>
      </Group>

      <Group
        checked={infra === "current"}
        onToggle={() => setInfra((v) => (v === "current" ? null : "current"))}
        title="Infrastructure in use — Vercel, Cloudinary, Redis, SQL Server"
        required
        hint={infra === "current" ? "Used for this table" : "Choose one of the two infrastructures"}
      >
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-bold text-slate-800">USD exchange rate</span>
          <NumInput value={usdRate} onChange={setUsdRate} />
          <span className="text-xs text-gray-500">₫ / USD — edit when the exchange rate changes</span>
        </label>
        <LineList defs={CURRENT_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={infra === "cheap"}
        onToggle={() => setInfra((v) => (v === "cheap" ? null : "cheap"))}
        title="Cheapest infrastructure — VPS 30,000–150,000 ₫ (years 2–3)"
        required
        hint={infra === "cheap" ? "Used for this table" : "Choose one of the two infrastructures"}
      >
        <p className="mb-3 text-sm text-gray-600">
          Self-host a machine in Vietnam. Edit the plan price you see on GenCloud / AZDIGI / Vinahost. Do not add it on top of
          the stack already in use.
        </p>
        <LineList defs={CHEAP_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={ops === "manual"}
        onToggle={() => setOps((v) => (v === "manual" ? null : "manual"))}
        title="Version A — manual KYC + manual support"
        required
        hint={ops === "manual" ? "Used for this table" : "Choose one of the two operating models"}
      >
        <p className="mb-3 text-sm text-gray-600">
          Fits a student project and under 50 dossiers a month. Edit the FTE salary if local pay differs.
        </p>
        <LineList defs={MANUAL_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={ops === "hybrid"}
        onToggle={() => setOps((v) => (v === "hybrid" ? null : "hybrid"))}
        title="Version B — eKYC + automated support combined with manual"
        required
        hint={ops === "hybrid" ? "Used for this table" : "Choose one of the two operating models"}
      >
        <p className="mb-3 text-sm text-gray-600">
          Edit the VNPT / FPT plan price when the vendor changes the rate card. A bot does not replace every person.
        </p>
        <LineList defs={HYBRID_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.legal}
        onToggle={() => toggleOpt("legal")}
        title="Legal · tax · digital signature of the platform company"
        hint="Optional"
      >
        <LineList defs={LEGAL_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.partner}
        onToggle={() => toggleOpt("partner")}
        title="External org / business partnership — startup profile consulting"
        hint="Optional — collect dossier packages and pay partners"
      >
        <p className="mb-3 text-sm text-gray-600">
          The marketplace does not practice law or accounting itself. It connects creators with law firms, accounting services, and incubators. There is revenue
          (the creator pays for a package) and cost (paying partners and commission). Check the child rows so each side adds up correctly.
        </p>
        <LineList defs={PARTNER_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.pay}
        onToggle={() => toggleOpt("pay")}
        title="Bank / payment gateway"
        hint="Optional — VietQR defaults to 0% GMV"
      >
        <LineList defs={PAY_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.office}
        onToggle={() => toggleOpt("office")}
        title="Office / coworking / equipment"
        hint="Optional — leave off if remote"
      >
        <LineList defs={OFFICE_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.insure}
        onToggle={() => toggleOpt("insure")}
        title="Data and liability insurance"
        hint="Optional"
      >
        <LineList defs={INSURE_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.tools}
        onToggle={() => toggleOpt("tools")}
        title="Operations tools — Workspace, OTP, Zalo OA"
        hint="Optional"
      >
        <LineList defs={TOOLS_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.grow}
        onToggle={() => toggleOpt("grow")}
        title="Ecosystem — schools, incubators, events, PR"
        hint="Optional"
      >
        <LineList defs={GROW_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.founder}
        onToggle={() => toggleOpt("founder")}
        title="Minimum founder salary"
        hint="Optional"
      >
        <LineList defs={FOUNDER_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      <Group
        checked={opt.marketing}
        onToggle={() => toggleOpt("marketing")}
        title="Marketing / content / ads"
        hint="Optional"
      >
        <LineList defs={MARKETING_LINES} lines={lines} scenario={scenario} onPatch={patchLine} usdRate={usdRate} gmvSuccessQ={gmvSuccessQ} />
      </Group>

      {ready ? pnlBox : null}
    </div>
  );
}

function Group({
  checked,
  onToggle,
  title,
  required,
  hint,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
        checked ? "border-emerald-200" : "border-gray-200"
      }`}
    >
      <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="mt-1 h-4 w-4 shrink-0 accent-emerald-700"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black text-slate-900">{title}</span>
          {!checked && hint ? (
            <span className={`text-[11px] ${required ? "text-amber-700" : "text-gray-400"}`}>{hint}</span>
          ) : null}
        </span>
        {required ? (
          <span className="mt-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-800">
            Required
          </span>
        ) : (
          <span className="mt-0.5 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-black text-gray-500">
            Optional
          </span>
        )}
      </label>
      {checked ? <div className="border-t border-gray-100 px-4 py-4">{children}</div> : null}
    </div>
  );
}

function LineList({
  defs,
  lines,
  scenario,
  onPatch,
  usdRate,
  gmvSuccessQ,
  gmvRewardQ = 0,
  gmvDonationQ = 0,
}: {
  defs: LineDef[];
  lines: Record<string, LineLive>;
  scenario: Scenario;
  onPatch: (id: string, patch: Partial<LineLive>) => void;
  usdRate: number;
  gmvSuccessQ: number;
  gmvRewardQ?: number;
  gmvDonationQ?: number;
}) {
  return (
    <ul className="space-y-2">
      {defs.map((def) => {
        const row = lines[def.id] ?? { on: def.defaultOn, value: def.value(scenario) };
        const isRev = def.side === "revenue" || def.id.startsWith("rev.");
        let shown = "";
        if (row.on && def.id === "rev.fee") {
          const q = gmvSuccessQ * (row.value / 100);
          shown = `${trieu(q)}/quarter · ${trieu(q * 4)}/year`;
        } else if (row.on && def.id === "rev.tip") {
          const q = gmvDonationQ * (row.value / 100);
          shown = `${trieu(q)}/quarter · ${trieu(q * 4)}/year`;
        } else if (row.on && def.id === "rev.refund") {
          const q = gmvRewardQ * (row.value / 100);
          shown = `${trieu(q)} refunded/quarter`;
        } else if (row.on && def.unit === "pct_gmv") {
          shown = `${trieu(gmvSuccessQ * (row.value / 100))}/quarter`;
        } else if (row.on && def.unit !== "pct") {
          const month = toTrieu(row.value, def.unit, usdRate);
          shown = isRev && !def.id.startsWith("rev.")
            ? `${trieu(month)}/month · ${trieu(month * 3)}/quarter`
            : def.id.startsWith("rev.")
              ? `${trieu(month)}/quarter`
              : `${trieu(month)}/month`;
        }
        return (
          <li
            key={def.id}
            className={`rounded-xl px-3 py-2 ${row.on ? "bg-slate-50" : "bg-white opacity-60"}`}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={row.on}
                  onChange={() => onPatch(def.id, { on: !row.on })}
                  className="mt-1 h-3.5 w-3.5 shrink-0 accent-emerald-700"
                />
                <span>
                  <span className="flex flex-wrap items-center gap-2">
                    {def.side === "revenue" ? (
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800">
                        REV
                      </span>
                    ) : def.id.startsWith("rev.") ? null : (
                      <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-black text-slate-700">
                        COST
                      </span>
                    )}
                    <span className="text-sm font-bold text-slate-900">{def.name}</span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{def.note}</span>
                </span>
              </label>
              <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                <div className="flex items-center gap-1.5">
                  <NumInput
                    value={row.value}
                    onChange={(n) => onPatch(def.id, { value: n })}
                    disabled={!row.on}
                  />
                  <span className="whitespace-nowrap text-[11px] font-bold text-gray-500">
                    {lineUnitLabel(def)}
                  </span>
                </div>
                {shown ? (
                  <span className="text-[11px] font-black tabular-nums text-emerald-800">{shown}</span>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function NumInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState(() => formatInput(value));
  useEffect(() => {
    setText(formatInput(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="decimal"
      disabled={disabled}
      value={text}
      onChange={(e) => {
        const raw = e.target.value.replace(/\s/g, "");
        setText(raw);
        const parsed = parseInput(raw);
        if (parsed !== null) onChange(parsed);
      }}
      onBlur={() => setText(formatInput(value))}
      className="w-28 rounded-lg border border-gray-200 bg-white px-2 py-1 text-right text-sm font-black tabular-nums text-slate-900 disabled:bg-gray-100"
    />
  );
}

function formatInput(n: number) {
  if (Number.isInteger(n)) return String(n);
  return String(n).replace(".", ",");
}

function parseInput(raw: string): number | null {
  const s = raw.trim().replace(/\s/g, "");
  if (!s || s === "-" || s === "," || s === ".") return null;
  if (s.includes(",")) {
    const n = Number(s.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    const n = Number(s.replace(/\./g, ""));
    return Number.isFinite(n) ? n : null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function Choice({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-black ${
        active ? "bg-emerald-700 text-white" : "border border-gray-200 bg-white text-gray-600"
      }`}
    >
      {label}
    </button>
  );
}

function PnlCol({
  label,
  rows,
  highlight,
}: {
  label: string;
  rows: [string, string][];
  highlight: number;
}) {
  return (
    <div className="bg-white p-4">
      <div className="mb-2 text-[11px] font-black uppercase tracking-widest text-emerald-800">{label}</div>
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-gray-500">{k}</dt>
            <dd className="font-bold tabular-nums text-slate-900">{v}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t pt-2">
          <dt className="font-black">Results</dt>
          <dd className={`font-black tabular-nums ${highlight >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
            {trieu(highlight)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
