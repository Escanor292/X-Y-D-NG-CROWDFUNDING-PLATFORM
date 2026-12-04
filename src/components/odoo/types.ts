export type OdooAppId =
  | "sales"
  | "pos"
  | "purchase"
  | "inventory"
  | "invoicing"
  | "crm"
  | "wallet"
  | "channels"
  | "settings";

export interface OdooWalletData {
  availableBalance: number;
  pendingEscrow: number;
  totalWithdrawn: number;
  totalRevenue: number;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  bankCode?: string | null;
  isSimulation: boolean;
  transactions: {
    id: string;
    type: "CREDIT" | "DEBIT" | "PAYOUT" | "ESCROW_HOLD";
    amount: number;
    description: string;
    createdAt: string;
    status: "COMPLETED" | "PENDING" | "HOLD";
    referenceCode?: string;
  }[];
  payoutRequests: {
    id: string;
    requestCode: string;
    amount: number;
    bankName: string;
    bankAccount: string;
    accountName: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    createdAt: string;
    isSimulated?: boolean;
  }[];
}

export interface OdooChannelConfig {
  shopeeConnected: boolean;
  shopeeShopName?: string;
  tiktokConnected: boolean;
  tiktokShopName?: string;
  storefrontDomain?: string;
  storefrontSubdomain: string;
  autoSyncStock: boolean;
  autoPullOrders: boolean;
}

export interface OdooChatterNote {
  id: string;
  orderId: string;
  authorName: string;
  content: string;
  createdAt: string;
  type: "NOTE" | "ACTIVITY";
}

export interface OdooOrder {
  id: string;
  transferCode?: string | null;
  amount: number | string;
  chargeAmount?: number | string | null;
  status: string;
  paymentMethod: string;
  fulfillmentStatus: string;
  backerName?: string | null;
  notes?: string | null;
  createdAt: string;
  chatter?: OdooChatterNote[];
  users?: {
    id: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    image: string | null;
  } | null;
  campaigns?: {
    id: string;
    title: string;
    status: string;
  } | null;
  rewards?: {
    id: string;
    title: string;
    price: number | string;
    stock: number | null;
  } | null;
}

export interface OdooProduct {
  id: string;
  title: string;
  price: number | string;
  stock: number | null;
  shippingType?: string | null;
  category?: string;
  sku?: string;
  location?: string;
  lot?: string;
  campaigns?: {
    id: string;
    title: string;
  } | null;
}

export interface OdooCustomer {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  image: string | null;
  createdAt: string;
  _count?: {
    pledges: number;
  };
}

export interface OdooInvoice {
  id: string;
  invoiceNumber: string;
  backerName: string;
  campaignTitle: string;
  totalAmount: number | string;
  paymentMethod: string;
  status: string;
  issuedAt: string;
}

export interface OdooTransaction {
  id: string;
  transferType: string;
  transferAmount: number | string;
  content: string;
  createdAt: string;
}

// Purchase module
export interface OdooPurchaseLine {
  rewardId?: string;
  name: string;
  qty: number;
  unitCost: number;
  amount: number;
}

export interface OdooPurchaseOrder {
  id: string;
  poNumber: string;
  vendorName: string;
  vendorPhone?: string;
  orderDate: string;
  lines: OdooPurchaseLine[];
  totalAmount: number;
  status: "DRAFT" | "CONFIRMED" | "RECEIVED" | "CANCELLED";
  notes?: string;
}

export interface OdooVendor {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  category: string;
}

// Advanced Inventory: Stock Moves & Locations
export interface OdooStockMove {
  id: string;
  ref: string;
  type: "IN" | "OUT" | "ADJUST";
  productName: string;
  qty: number;
  sourceLocation: string;
  destLocation: string;
  date: string;
  status: "DONE" | "PENDING";
}

// Vietnamese Double-entry Accounting
export interface OdooJournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  label: string;
}

export interface OdooJournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  ref: string;
  lines: OdooJournalLine[];
  totalDebit: number;
  totalCredit: number;
}

// CRM Pipeline
export interface OdooOpportunity {
  id: string;
  title: string;
  customerName: string;
  email?: string;
  phone?: string;
  expectedRevenue: number;
  stage: "LEAD" | "QUALIFIED" | "PROPOSITION" | "WON" | "LOST";
  priority: 1 | 2 | 3;
}

// POS Cashier Session
export interface OdooPosSession {
  id: string;
  cashierName: string;
  openingCash: number;
  closingCash: number | null;
  totalCashSales: number;
  totalQrSales: number;
  openedAt: string;
  closedAt: string | null;
  status: "OPEN" | "CLOSED";
}

export interface OdooStats {
  totalRevenue: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  totalProducts: number;
  totalCustomers: number;
  lowStockCount: number;
  totalPurchaseExpense: number;
  activeOpportunitiesCount: number;
}
