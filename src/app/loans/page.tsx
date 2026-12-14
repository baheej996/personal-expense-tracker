"use client";

import { useMemo, useState } from "react";
import { ChevronRight, HandCoins, Search, UserPlus } from "lucide-react";
import { useExpenses } from "@/components/ExpenseProvider";
import { PersonLedger } from "@/components/loans/PersonLedger";
import { PersonAvatar, buildReminderLink } from "@/components/loans/loanUi";
import { summarizeLoans } from "@/lib/finance";
import { formatINR, formatRelativeDate } from "@/lib/format";

type Tab = "all" | "get" | "give" | "settled";
type SortBy = "recent" | "highest" | "name";

export default function LoansPage() {
  const { loans, openAddModal } = useExpenses();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("recent");
  const [selected, setSelected] = useState<string | null>(null);

  const summary = useMemo(() => summarizeLoans(loans), [loans]);

  const people = useMemo(
    () =>
      summary.people.map((p) => ({
        ...p,
        // Net from your point of view: + you will get, - you will give
        net: Math.round((p.owedToYou - p.youOwe) * 100) / 100,
      })),
    [summary]
  );

  const counts = useMemo(
    () => ({
      all: people.length,
      get: people.filter((p) => p.net > 0).length,
      give: people.filter((p) => p.net < 0).length,
      settled: people.filter((p) => p.net === 0).length,
    }),
    [people]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = people.filter((p) => {
      if (tab === "get" && p.net <= 0) return false;
      if (tab === "give" && p.net >= 0) return false;
      if (tab === "settled" && p.net !== 0) return false;
      return !q || p.person.toLowerCase().includes(q);
    });
    list.sort((a, b) => {
      if (sortBy === "highest") return Math.abs(b.net) - Math.abs(a.net);
      if (sortBy === "name") return a.person.localeCompare(b.person);
      return b.lastDate.localeCompare(a.lastDate);
    });
    return list;
  }, [people, tab, search, sortBy]);

  const selectedKey = selected?.toLowerCase() ?? null;
  const selectedEntries = useMemo(
    () => (selectedKey ? loans.filter((l) => l.person.trim().toLowerCase() === selectedKey) : []),
    [loans, selectedKey]
  );

  if (selected) {
    const displayName =
      people.find((p) => p.person.toLowerCase() === selectedKey)?.person ?? selected;
    return (
      <PersonLedger
        person={displayName}
        entries={selectedEntries}
        onBack={() => setSelected(null)}
      />
    );
  }

  const tabs: Array<{ value: Tab; label: string }> = [
    { value: "all", label: "All" },
    { value: "get", label: "To get" },
    { value: "give", label: "To give" },
    { value: "settled", label: "Settled" },
  ];

  return (
    <div className="space-y-4 pb-20">
      {/* Header band with totals */}
      <div className="overflow-hidden rounded-2xl bg-indigo-700 text-white shadow-sm">
        <div className="flex items-center gap-3 px-5 pt-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <HandCoins className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold sm:text-xl">Loans &amp; Debts</h1>
            <p className="text-xs text-indigo-200">Money you lent, borrowed, and got back</p>
          </div>
        </div>

        <div className="mt-4 flex gap-1 px-4" role="tablist" aria-label="Filter people">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setTab(t.value)}
              className={`relative px-3 pb-2.5 text-xs font-semibold uppercase tracking-wide transition-colors sm:text-sm ${
                tab === t.value ? "text-white" : "text-indigo-200 hover:text-white"
              }`}
            >
              {t.label}
              <span className="ml-1 text-[10px] opacity-70">{counts[t.value]}</span>
              {tab === t.value && (
                <span className="absolute inset-x-2 bottom-0 h-1 rounded-t bg-amber-400" />
              )}
            </button>
          ))}
        </div>

        <div className="mx-3 mb-3 grid grid-cols-2 divide-x divide-slate-100 rounded-xl bg-white text-center sm:mx-4">
          <div className="px-3 py-3">
            <p className="text-sm text-slate-600">You will get</p>
            <p className="text-xl font-bold tabular-nums text-emerald-600 sm:text-2xl">
              {formatINR(summary.totalOwedToYou)}
            </p>
          </div>
          <div className="px-3 py-3">
            <p className="text-sm text-slate-600">You will give</p>
            <p className="text-xl font-bold tabular-nums text-rose-600 sm:text-2xl">
              {formatINR(summary.totalYouOwe)}
            </p>
          </div>
        </div>
      </div>

      {/* Search + sort */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search person"
            aria-label="Search person"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          aria-label="Sort people"
          className="rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="recent">Recent</option>
          <option value="highest">Highest</option>
          <option value="name">A–Z</option>
        </select>
      </div>

      {/* People list */}
      {people.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <HandCoins className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No loans yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add a person to start tracking money you lend or borrow.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs">
          No one matches this filter.
        </div>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {visible.map((p) => (
            <li key={p.person.toLowerCase()} className="flex border-b border-slate-100 last:border-b-0">
              <button
                type="button"
                onClick={() => setSelected(p.person)}
                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
              >
                <PersonAvatar name={p.person} />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-slate-900">{p.person}</p>
                  <p className="text-xs text-slate-500">{formatRelativeDate(p.lastDate)}</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-slate-300 lg:hidden" />
              </button>
              <div
                className={`flex w-32 shrink-0 flex-col items-end justify-center px-4 sm:w-44 ${
                  p.net > 0 ? "bg-emerald-50/70" : p.net < 0 ? "bg-rose-50/70" : "bg-slate-50/70"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelected(p.person)}
                  className={`text-base font-semibold tabular-nums ${
                    p.net > 0 ? "text-emerald-600" : p.net < 0 ? "text-rose-600" : "text-slate-500"
                  }`}
                >
                  {formatINR(Math.abs(p.net))}
                </button>
                <span className="text-[11px] text-slate-500">
                  {p.net > 0 ? "you'll get" : p.net < 0 ? "you'll give" : "settled"}
                </span>
                {p.net > 0 && (
                  <a
                    href={buildReminderLink(p.person, p.net)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-600 hover:text-indigo-800"
                  >
                    Remind ›
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Floating add button */}
      <button
        type="button"
        onClick={() => openAddModal({ loanPreset: { kind: "lent" } })}
        className="fixed bottom-24 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-rose-700 px-5 py-3.5 text-sm font-semibold uppercase tracking-wide text-white shadow-lg shadow-rose-900/25 transition-colors hover:bg-rose-800 lg:bottom-8 lg:right-8"
      >
        <UserPlus className="h-5 w-5" />
        Add person
      </button>
    </div>
  );
}
