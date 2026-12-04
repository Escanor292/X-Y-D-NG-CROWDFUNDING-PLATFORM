import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();
    const { warehouseId = "wh-default", paymentMethod = "CASH", cashGiven = 0, discountAmount = 0, items = [], customerPhone } = body;

    let subtotal = 0;
    for (const item of items) {
      subtotal += (item.unitPrice || 100000) * (item.quantity || 1);
    }

    const vatAmount = Math.round(subtotal * 0.08); // 8% VAT
    const totalAmount = Math.max(0, subtotal + vatAmount - discountAmount);
    const cashChange = paymentMethod === "CASH" ? Math.max(0, cashGiven - totalAmount) : 0;
    const receiptCode = `HD-POS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    return NextResponse.json({
      success: true,
      data: {
        orderId: `pos-${crypto.randomUUID().slice(0, 8)}`,
        receiptCode,
        subtotal,
        vatAmount,
        totalAmount,
        cashGiven,
        cashChange,
        paymentMethod,
        k80PrintContent: {
          storeName: "TU TE STORE - POS RETAIL BRANCH",
          hotline: "1900 6868",
          invoiceNumber: receiptCode,
          cashierName: session?.user?.name || "POS cashier",
          customerPhone: customerPhone || "Walk-in guest",
          date: new Date().toLocaleString("vi-VN"),
          lines: items.map((i: any) => ({
            name: i.barcode ? `SP [${i.barcode}]` : "Products",
            qty: i.quantity,
            price: i.unitPrice,
            total: i.quantity * i.unitPrice,
          })),
          footer: "Thank you! Returns within 7 days with the invoice, under the Escrow policy.",
        },
      },
    }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

