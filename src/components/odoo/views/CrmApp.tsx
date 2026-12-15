"use client";

import { useState } from "react";
import {
  Users,
  Mail,
  Phone,
  Calendar,
  HeartHandshake,
  TrendingUp,
  Award,
  ChevronRight,
} from "lucide-react";
import type { OdooCustomer, OdooOpportunity } from "../types";
import { vnd } from "@/lib/odoo/money";

interface Props {
  customers: OdooCustomer[];
  opportunities?: OdooOpportunity[];
  searchQuery: string;
  activeSubTab: string;
  onUpdateOpportunityStage?: (oppId: string, stage: any) => Promise<any>;
}

const STAGES = [
  { id: "LEAD", label: "New lead", color: "border-gray-300 bg-gray-50/70" },
  { id: "QUALIFIED", label: "Eligible", color: "border-blue-300 bg-blue-50/30" },
  { id: "PROPOSITION", label: "Proposing a package", color: "border-amber-300 bg-amber-50/30" },
  { id: "WON", label: "Sponsorship won", color: "border-emerald-300 bg-emerald-50/40" },
];

export function CrmApp({
  customers,
  opportunities = [],
  searchQuery,
  activeSubTab,
  onUpdateOpportunityStage,
}: Props) {
  const [tab, setTab] = useState<"pipeline" | "contacts">(
    activeSubTab === "contacts" ? "contacts" : "pipeline"
  );
  const [updatingOppId, setUpdatingOppId] = useState<string | null>(null);

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const name = (c.name || "").toLowerCase();
    const email = (c.email || "").toLowerCase();
    const phone = (c.phone || "").toLowerCase();
    return name.includes(q) || email.includes(q) || phone.includes(q);
  });

  const filteredOpportunities = opportunities.filter((o) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return o.title.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
  });

  const handleAdvanceStage = async (oppId: string, currentStage: string) => {
    if (!onUpdateOpportunityStage) return;
    const order = ["LEAD", "QUALIFIED", "PROPOSITION", "WON"];
    const nextIdx = order.indexOf(currentStage) + 1;
    if (nextIdx >= order.length) return;
    const nextStage = order[nextIdx];

    try {
      setUpdatingOppId(oppId);
      await onUpdateOpportunityStage(oppId, nextStage);
    } finally {
      setUpdatingOppId(null);
    }
  };

  const totalPipelineRevenue = opportunities
    .filter((o) => o.stage !== "WON" && o.stage !== "LOST")
    .reduce((s, o) => s + o.expectedRevenue, 0);

  const wonRevenue = opportunities
    .filter((o) => o.stage === "WON")
    .reduce((s, o) => s + o.expectedRevenue, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header Info & Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-gray-200 gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">
            Customers & opportunity pipeline (CRM)
          </h1>
          <p className="text-xs text-gray-500">
            Manage sponsor relationships, donors, and the supporter address book
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("pipeline")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "pipeline"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Opportunity pipeline ({opportunities.length})
          </button>
          <button
            onClick={() => setTab("contacts")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "contacts"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Contact list ({customers.length})
          </button>
        </div>
      </div>

      {tab === "pipeline" ? (
        /* CRM Opportunity Pipeline Kanban */
        <div className="space-y-4">
          {/* Pipeline KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Open pipeline value
              </div>
              <div className="mt-1 text-2xl font-bold text-pgreen">
                {vnd(totalPipelineRevenue)}
              </div>
              <div className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Potential sponsorships
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Closed won
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">
                {vnd(wonRevenue)}
              </div>
              <div className="mt-1 text-xs text-gray-500">Signed sponsorship commitment</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total opportunities
              </div>
              <div className="mt-1 text-2xl font-bold text-gray-900">
                {opportunities.length} partners
              </div>
              <div className="mt-1 text-xs text-gray-500">Tracked in the funnel</div>
            </div>
          </div>

          {/* Kanban Columns */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {STAGES.map((col) => {
              const colOpps = filteredOpportunities.filter((o) => o.stage === col.id);
              const colAmount = colOpps.reduce((s, o) => s + o.expectedRevenue, 0);

              return (
                <div
                  key={col.id}
                  className={`rounded-xl border ${col.color} p-3 flex flex-col min-h-[420px]`}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
                    <div>
                      <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                        {col.label}
                      </h3>
                      <div className="text-[0.6875rem] font-bold text-pgreen mt-0.5">
                        {vnd(colAmount)}
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-gray-600 shadow-sm">
                      {colOpps.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1 overflow-y-auto">
                    {colOpps.map((opp) => (
                      <div
                        key={opp.id}
                        className="rounded-lg bg-white p-3.5 border border-gray-200 shadow-sm hover:shadow-md hover:border-pgreen transition space-y-2"
                      >
                        <div className="text-xs font-bold text-gray-900 line-clamp-2">
                          {opp.title}
                        </div>
                        <div className="text-xs font-semibold text-pgreen">
                          {vnd(opp.expectedRevenue)}
                        </div>

                        <div className="pt-2 border-t border-gray-100 text-[0.6875rem] text-gray-600 space-y-1">
                          <div className="font-medium text-gray-900">{opp.customerName}</div>
                          {opp.phone && <div className="text-gray-400">{opp.phone}</div>}
                        </div>

                        {col.id !== "WON" && (
                          <div className="pt-1 flex justify-end">
                            <button
                              disabled={updatingOppId === opp.id}
                              onClick={() => handleAdvanceStage(opp.id, opp.stage)}
                              className="inline-flex items-center gap-1 rounded bg-pgreen/10 hover:bg-pgreen hover:text-white px-2 py-1 text-[0.625rem] font-bold text-pgreen transition disabled:opacity-50"
                            >
                              <span>Next stage</span>
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Customers Directory Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredCustomers.length === 0 ? (
            <div className="col-span-full py-12 text-center text-gray-400 text-xs">
              No customer records found
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div
                key={customer.id}
                className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-50 text-pgreen flex items-center justify-center font-bold text-sm">
                        {customer.image ? (
                          <img
                            src={customer.image}
                            alt={customer.name || "User"}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          (customer.name?.[0] || "U").toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-gray-900">
                          {customer.name || "Anonymous user"}
                        </div>
                        <span className="inline-block mt-0.5 rounded bg-gray-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-gray-600 uppercase">
                          {customer.role || "BACKER"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-gray-600">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{customer.email || "No email yet"}</span>
                    </div>
                    {customer.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-gray-400 text-[0.6875rem]">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>Joined: {new Date(customer.createdAt).toLocaleDateString("en-GB")}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-gray-500">Supporters:</span>
                  <span className="font-bold text-pgreen flex items-center gap-1">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    {customer._count?.pledges || 0} orders
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
