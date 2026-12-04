import type {
  OdooPurchaseOrder,
  OdooVendor,
  OdooStockMove,
  OdooJournalEntry,
  OdooOpportunity,
  OdooChatterNote,
  OdooPosSession,
} from "@/components/odoo/types";

// In-memory persistent ERP state for mock-free real extended features
export interface ErpStoreState {
  purchaseOrders: OdooPurchaseOrder[];
  vendors: OdooVendor[];
  stockMoves: OdooStockMove[];
  journalEntries: OdooJournalEntry[];
  opportunities: OdooOpportunity[];
  chatter: OdooChatterNote[];
  posSession: OdooPosSession;
}

const INITIAL_VENDORS: OdooVendor[] = [
  {
    id: "v1",
    name: "Kim Long Printing & Packaging Company",
    contactPerson: "Nguyễn Văn Hùng",
    email: "kimlong.print@gmail.com",
    phone: "0908 123 456",
    address: "Tan Binh Industrial Park, Ho Chi Minh City",
    category: "Packaging & printing",
  },
  {
    id: "v2",
    name: "Bat Trang Vietnam Ceramics Workshop",
    contactPerson: "Trần Thị Mai",
    email: "battrang.viet@craft.vn",
    phone: "0912 345 678",
    address: "Gia Lâm, Hà Nội",
    category: "Handmade gifts",
  },
  {
    id: "v3",
    name: "Sen Viet Organic Produce Cooperative",
    contactPerson: "Lê Hoàng Nam",
    email: "senviet.organic@tute.vn",
    phone: "0987 654 321",
    address: "Đồng Tháp",
    category: "Food & Tea",
  },
];

const INITIAL_POS_SESSION: OdooPosSession = {
  id: "POS-SESS-001",
  cashierName: "Admin cashier",
  openingCash: 2000000,
  closingCash: null,
  totalCashSales: 450000,
  totalQrSales: 890000,
  openedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  closedAt: null,
  status: "OPEN",
};

const INITIAL_OPPORTUNITIES: OdooOpportunity[] = [
  {
    id: "opp-1",
    title: "Sponsor 500 gift packs for the Highland Children campaign",
    customerName: "GreenTech VN Group",
    email: "csr@greentech.vn",
    phone: "0934 112 233",
    expectedRevenue: 150000000,
    stage: "PROPOSITION",
    priority: 3,
  },
  {
    id: "opp-2",
    title: "TuTe Partner 2026 business partnership plan",
    customerName: "Orient Commercial Joint Stock Bank",
    email: "contact@partner.com",
    phone: "0903 555 777",
    expectedRevenue: 300000000,
    stage: "QUALIFIED",
    priority: 2,
  },
  {
    id: "opp-3",
    title: "Sponsor seeds and a community book library",
    customerName: "Quỹ Bồ Đề Tâm",
    email: "quy.bodetam@charity.org",
    phone: "0977 888 999",
    expectedRevenue: 50000000,
    stage: "WON",
    priority: 3,
  },
  {
    id: "opp-4",
    title: "Order 200 year-end thank-you gift combos",
    customerName: "Alpha Star Joint Stock Company",
    email: "hr@alphastar.vn",
    phone: "0911 223 344",
    expectedRevenue: 70000000,
    stage: "LEAD",
    priority: 1,
  },
];

const INITIAL_JOURNAL_ENTRIES: OdooJournalEntry[] = [
  {
    id: "je-01",
    entryNumber: "BNK1/2026/001",
    date: new Date().toISOString(),
    ref: "Reconcile VietQR transfers into the Escrow account",
    lines: [
      { accountCode: "112", accountName: "Bank balance at Vietcombank", debit: 25000000, credit: 0, label: "Campaign contributions received" },
      { accountCode: "131", accountName: "Receivable from customers/Backers", debit: 0, credit: 25000000, label: "Settle order" },
    ],
    totalDebit: 25000000,
    totalCredit: 25000000,
  },
  {
    id: "je-02",
    entryNumber: "POS/2026/042",
    date: new Date(Date.now() - 86400000).toISOString(),
    ref: "Souvenir sales revenue at the POS counter",
    lines: [
      { accountCode: "111", accountName: "Cash in the drawer", debit: 3450000, credit: 0, label: "Collect in-store retail sales" },
      { accountCode: "511", accountName: "Revenue from sales of goods and services", debit: 0, credit: 3194444, label: "Revenue before tax" },
      { accountCode: "3331", accountName: "VAT payable", debit: 0, credit: 255556, label: "VAT 8%" },
    ],
    totalDebit: 3450000,
    totalCredit: 3450000,
  },
  {
    id: "je-03",
    entryNumber: "BILL/2026/012",
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
    ref: "Stock in from supplier Kim Long",
    lines: [
      { accountCode: "156", accountName: "Inventory goods", debit: 12000000, credit: 0, label: "Stock in shirts and souvenirs" },
      { accountCode: "331", accountName: "Payable to sellers (suppliers)", debit: 0, credit: 12000000, label: "Kim Long supplier payables" },
    ],
    totalDebit: 12000000,
    totalCredit: 12000000,
  },
];

const INITIAL_PURCHASE_ORDERS: OdooPurchaseOrder[] = [
  {
    id: "po-1",
    poNumber: "PO-2026-001",
    vendorName: "Kim Long Printing & Packaging Company",
    vendorPhone: "0908 123 456",
    orderDate: new Date(Date.now() - 3 * 86400000).toISOString(),
    lines: [
      { name: "Tu Te Fund commemorative T-shirt (100% cotton)", qty: 100, unitCost: 110000, amount: 11000000 },
      { name: "Handmade A5 foil-stamped notebook", qty: 50, unitCost: 35000, amount: 1750000 },
    ],
    totalAmount: 12750000,
    status: "RECEIVED",
    notes: "Full quantity counted and received into the Central Warehouse",
  },
  {
    id: "po-2",
    poNumber: "PO-2026-002",
    vendorName: "Sen Viet Organic Produce Cooperative",
    vendorPhone: "0987 654 321",
    orderDate: new Date().toISOString(),
    lines: [
      { name: "Tay Ho lotus tea, 100g vacuum-sealed", qty: 80, unitCost: 75000, amount: 6000000 },
    ],
    totalAmount: 6000000,
    status: "CONFIRMED",
    notes: "Expected delivery within the next 2 days",
  },
];

const INITIAL_STOCK_MOVES: OdooStockMove[] = [
  {
    id: "sm-1",
    ref: "IN/PO-2026-001",
    type: "IN",
    productName: "Tu Te Fund commemorative T-shirt (100% cotton)",
    qty: 100,
    sourceLocation: "Supplier Kim Long",
    destLocation: "Central warehouse",
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: "DONE",
  },
  {
    id: "sm-2",
    ref: "OUT/PLEDGE-789",
    type: "OUT",
    productName: "Tu Te Fund commemorative T-shirt (100% cotton)",
    qty: 2,
    sourceLocation: "Central warehouse",
    destLocation: "Customer (Shipping)",
    date: new Date().toISOString(),
    status: "DONE",
  },
  {
    id: "sm-3",
    ref: "ADJ/INV-004",
    type: "ADJUST",
    productName: "Handmade A5 foil-stamped notebook",
    qty: 5,
    sourceLocation: "Inventory count",
    destLocation: "Central warehouse",
    date: new Date().toISOString(),
    status: "DONE",
  },
];

// Global in-memory singleton to persist across hot reloads in dev/runtime
declare global {
  var __ODOO_ERP_STORE__: ErpStoreState | undefined;
}

export function getErpStore(): ErpStoreState {
  if (!global.__ODOO_ERP_STORE__) {
    global.__ODOO_ERP_STORE__ = {
      purchaseOrders: INITIAL_PURCHASE_ORDERS,
      vendors: INITIAL_VENDORS,
      stockMoves: INITIAL_STOCK_MOVES,
      journalEntries: INITIAL_JOURNAL_ENTRIES,
      opportunities: INITIAL_OPPORTUNITIES,
      chatter: [],
      posSession: INITIAL_POS_SESSION,
    };
  }
  return global.__ODOO_ERP_STORE__;
}

