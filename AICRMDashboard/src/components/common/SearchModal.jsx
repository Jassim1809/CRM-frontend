import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  Users,
  Contact2,
  CalendarCheck,
  StickyNote,
  KanbanSquare,
  ArrowRight,
  Settings as SettingsIcon,
  Sparkles,
} from "lucide-react";
import { leadsApi, contactsApi, tasksApi, notesApi } from "../../lib/services";
import { currency } from "../../lib/format";
import { cn } from "../../lib/utils";

const QUICK_ACTIONS = [
  { id: "act-leads", title: "View All Leads", category: "Action", icon: Users, to: "/leads" },
  { id: "act-pipeline", title: "Open Pipeline Kanban", category: "Action", icon: KanbanSquare, to: "/pipeline" },
  { id: "act-contacts", title: "Open Contacts Directory", category: "Action", icon: Contact2, to: "/contacts" },
  { id: "act-tasks", title: "View Follow-ups & Tasks", category: "Action", icon: CalendarCheck, to: "/tasks" },
  { id: "act-notes", title: "Open Notes Board", category: "Action", icon: StickyNote, to: "/notes" },
  { id: "act-settings", title: "Account & Settings", category: "Action", icon: SettingsIcon, to: "/settings" },
];

export function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);

  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Focus input on open & fetch fresh search pool
  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }

    setTimeout(() => inputRef.current?.focus(), 50);

    setLoading(true);
    Promise.allSettled([
      leadsApi.list().catch(() => ({ leads: [] })),
      contactsApi.list().catch(() => ({ contacts: [] })),
      tasksApi.list().catch(() => ({ tasks: [] })),
      notesApi.list().catch(() => ({ notes: [] })),
    ])
      .then(([lRes, cRes, tRes, nRes]) => {
        setLeads(lRes.value?.leads || []);
        setContacts(cRes.value?.contacts || []);
        setTasks(tRes.value?.tasks || []);
        setNotes(nRes.value?.notes || []);
      })
      .finally(() => setLoading(false));
  }, [open]);

  // Global Esc & Arrow keys
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  // Build filtered list
  const results = [];

  if (selectedFilter === "all" || selectedFilter === "actions") {
    const matchedActions = QUICK_ACTIONS.filter(
      (a) => !q || a.title.toLowerCase().includes(q)
    );
    results.push(...matchedActions);
  }

  if (selectedFilter === "all" || selectedFilter === "leads") {
    const matchedLeads = leads
      .filter(
        (l) =>
          !q ||
          l.name?.toLowerCase().includes(q) ||
          l.company?.toLowerCase().includes(q) ||
          l.status?.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((l) => ({
        id: `lead-${l._id}`,
        title: l.name,
        subtitle: `${l.company || "No company"} · ${l.status || "New"}`,
        meta: l.value ? currency(l.value, { compact: true }) : null,
        category: "Lead",
        icon: Users,
        to: `/leads?highlight=${l._id}`,
      }));
    results.push(...matchedLeads);
  }

  if (selectedFilter === "all" || selectedFilter === "contacts") {
    const matchedContacts = contacts
      .filter(
        (c) =>
          !q ||
          c.name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.company?.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((c) => ({
        id: `contact-${c._id}`,
        title: c.name,
        subtitle: `${c.email || ""} ${c.company ? `· ${c.company}` : ""}`,
        meta: c.role || null,
        category: "Contact",
        icon: Contact2,
        to: `/contacts?highlight=${c._id}`,
      }));
    results.push(...matchedContacts);
  }

  if (selectedFilter === "all" || selectedFilter === "tasks") {
    const matchedTasks = tasks
      .filter(
        (t) =>
          !q ||
          t.title?.toLowerCase().includes(q) ||
          t.status?.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((t) => ({
        id: `task-${t._id}`,
        title: t.title,
        subtitle: `Priority: ${t.priority || "Medium"} · ${t.status || "Todo"}`,
        category: "Follow-up",
        icon: CalendarCheck,
        to: `/tasks`,
      }));
    results.push(...matchedTasks);
  }

  if (selectedFilter === "all" || selectedFilter === "notes") {
    const matchedNotes = notes
      .filter(
        (n) =>
          !q ||
          n.title?.toLowerCase().includes(q) ||
          n.content?.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((n) => ({
        id: `note-${n._id}`,
        title: n.title,
        subtitle: n.content?.slice(0, 50) || "Note entry",
        category: "Note",
        icon: StickyNote,
        to: `/notes`,
      }));
    results.push(...matchedNotes);
  }

  const handleSelect = (item) => {
    onClose();
    if (item.to) {
      navigate(item.to);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  const FILTERS = [
    { key: "all", label: "All" },
    { key: "leads", label: "Leads" },
    { key: "contacts", label: "Contacts" },
    { key: "tasks", label: "Tasks" },
    { key: "notes", label: "Notes" },
    { key: "actions", label: "Actions" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-black/10 animate-in fade-in zoom-in-95 duration-150"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-5 w-5 text-ink-soft shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search leads, contacts, tasks, notes, or actions..."
            className="w-full bg-transparent text-base text-ink placeholder:text-ink-soft/70 focus:outline-none"
          />
          {query ? (
            <button
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="rounded-lg p-1 text-ink-soft hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-1 rounded bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-soft border border-line">
              ESC
            </kbd>
          )}
        </div>

        {/* Filter Badges */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-line/60 bg-surface-muted/40 px-4 py-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => {
                setSelectedFilter(f.key);
                setSelectedIndex(0);
              }}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition",
                selectedFilter === f.key
                  ? "bg-brand-500 text-white shadow-sm"
                  : "bg-surface text-ink-soft hover:bg-surface-muted hover:text-ink border border-line/60"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {loading ? (
            <div className="py-12 text-center text-sm text-ink-soft">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent mr-2" />
              Searching CRM workspace…
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-sm text-ink-soft">
              No results found for &ldquo;<span className="font-semibold text-ink">{query}</span>&rdquo;
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item, index) => {
                const Icon = item.icon || Sparkles;
                const isSelected = index === selectedIndex;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition",
                      isSelected
                        ? "bg-brand-50 text-brand-900"
                        : "hover:bg-surface-muted text-ink"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          item.category === "Action"
                            ? "bg-indigo-50 text-indigo-600"
                            : item.category === "Lead"
                            ? "bg-brand-50 text-brand-600"
                            : item.category === "Contact"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{item.title}</p>
                        {item.subtitle && (
                          <p className="truncate text-xs text-ink-soft">{item.subtitle}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      {item.meta && (
                        <span className="rounded bg-surface px-2 py-0.5 text-xs font-semibold text-ink border border-line">
                          {item.meta}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-ink-soft/80 capitalize">
                        {item.category}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-soft/40" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-line bg-surface-muted/50 px-4 py-2.5 text-[11px] text-ink-soft">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded bg-surface px-1.5 py-0.5 border border-line font-semibold">↑</kbd>{" "}
              <kbd className="rounded bg-surface px-1.5 py-0.5 border border-line font-semibold">↓</kbd> to navigate
            </span>
            <span>
              <kbd className="rounded bg-surface px-1.5 py-0.5 border border-line font-semibold">↵</kbd> to select
            </span>
          </div>
          <span>Nexus CRM Spotlight</span>
        </div>
      </div>
    </div>
  );
}
