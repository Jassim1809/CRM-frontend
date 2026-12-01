import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Calendar,
  Layers,
  ArrowRight,
  Check,
  Trash2,
  X,
} from "lucide-react";
import { tasksApi, leadsApi } from "../../lib/services";
import { currency } from "../../lib/format";
import { cn } from "../../lib/utils";

const STORAGE_KEY = "nexus_crm_read_notifications";

export function NotificationsPopover({ open, onClose, onUnreadCountChange, containerRef }) {
  const [filter, setFilter] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  const popoverRef = useRef(null);
  const navigate = useNavigate();

  // Load real CRM data to generate timely notification alerts
  useEffect(() => {
    Promise.allSettled([
      tasksApi.list().catch(() => ({ tasks: [] })),
      leadsApi.list().catch(() => ({ leads: [] })),
    ]).then(([tRes, lRes]) => {
      const tasks = tRes.value?.tasks || [];
      const leads = lRes.value?.leads || [];

      const list = [];
      const now = new Date();
      const todayStr = now.toISOString().slice(0, 10);

      // 1. Overdue tasks
      const overdueTasks = tasks.filter(
        (t) => t.status !== "Completed" && t.dueDate && t.dueDate < todayStr
      );
      overdueTasks.slice(0, 2).forEach((t) => {
        list.push({
          id: `task-overdue-${t._id}`,
          type: "warning",
          icon: AlertTriangle,
          iconColor: "text-amber-500 bg-amber-50",
          title: "Follow-up Overdue",
          message: `"${t.title}" was due on ${t.dueDate.slice(0, 10)}.`,
          time: "Needs action",
          to: "/tasks",
        });
      });

      // 2. Tasks due today
      const todayTasks = tasks.filter(
        (t) => t.status !== "Completed" && t.dueDate && t.dueDate.startsWith(todayStr)
      );
      todayTasks.slice(0, 2).forEach((t) => {
        list.push({
          id: `task-today-${t._id}`,
          type: "info",
          icon: Calendar,
          iconColor: "text-sky-500 bg-sky-50",
          title: "Follow-up Due Today",
          message: `"${t.title}" is scheduled for today.`,
          time: "Today",
          to: "/tasks",
        });
      });

      // 3. High-value active deals in Proposal or Negotiation
      const highValue = leads.filter(
        (l) => (l.status === "Proposal" || l.status === "Negotiation") && (l.value || 0) >= 30000
      );
      highValue.slice(0, 2).forEach((l) => {
        list.push({
          id: `lead-prop-${l._id}`,
          type: "deal",
          icon: Layers,
          iconColor: "text-brand-600 bg-brand-50",
          title: "Deal in Progress",
          message: `${l.name} (${currency(l.value, { compact: true })}) is in ${l.status}.`,
          time: "Pipeline alert",
          to: "/pipeline",
        });
      });

      // 4. Won deals
      const won = leads.filter((l) => l.status === "Won");
      won.slice(0, 1).forEach((l) => {
        list.push({
          id: `lead-won-${l._id}`,
          type: "success",
          icon: CheckCircle2,
          iconColor: "text-emerald-600 bg-emerald-50",
          title: "Deal Closed Won!",
          message: `${l.name} closed with ${currency(l.value, { compact: true })} revenue!`,
          time: "Celebration",
          to: "/pipeline",
        });
      });

      // 5. AI Sales Copilot notification
      list.push({
        id: "ai-copilot-insight",
        type: "ai",
        icon: Sparkles,
        iconColor: "text-violet-600 bg-violet-50",
        title: "AI Pipeline Copilot Ready",
        message: "Gemini AI analyzed 6 high-probability deals with recommended next steps.",
        time: "Just now",
        to: "/pipeline",
      });

      setNotifications(list);
    });
  }, []);

  // Update parent unread count
  useEffect(() => {
    const unread = notifications.filter((n) => !readIds.includes(n.id)).length;
    onUnreadCountChange?.(unread);
  }, [notifications, readIds, onUnreadCountChange]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      const targetEl = containerRef?.current || popoverRef.current;
      if (targetEl && !targetEl.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, onClose, containerRef]);

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    const updated = Array.from(new Set([...readIds, ...allIds]));
    setReadIds(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const markAsRead = (id) => {
    if (readIds.includes(id)) return;
    const updated = [...readIds, id];
    setReadIds(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const clearAll = () => {
    setNotifications([]);
  };

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !readIds.includes(n.id);
    return true;
  });

  return (
    <div
      ref={popoverRef}
      className="absolute right-0 top-12 z-50 w-80 sm:w-96 overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-black/10 border border-line animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3 bg-surface">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm font-bold text-ink">Notifications</h3>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-semibold text-white">
              {unreadCount} new
            </span>
          ) : (
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-soft border border-line">
              All caught up
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 transition"
              title="Mark all as read"
            >
              <Check className="h-3.5 w-3.5" />
              Mark read
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-ink-soft hover:bg-surface-muted hover:text-ink transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-line/60 bg-surface-muted/30 px-3 py-1.5 gap-2">
        <button
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-lg px-2.5 py-1 text-xs font-medium transition",
            filter === "all"
              ? "bg-surface text-ink font-semibold shadow-sm border border-line/60"
              : "text-ink-soft hover:text-ink"
          )}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter("unread")}
          className={cn(
            "rounded-lg px-2.5 py-1 text-xs font-medium transition",
            filter === "unread"
              ? "bg-surface text-ink font-semibold shadow-sm border border-line/60"
              : "text-ink-soft hover:text-ink"
          )}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* List */}
      <div className="max-h-[360px] overflow-y-auto divide-y divide-line/60">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-soft">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500/70 mb-2" />
            <p className="font-semibold text-ink">You are all caught up!</p>
            <p className="text-xs text-ink-soft mt-0.5">No new notifications to show.</p>
          </div>
        ) : (
          filtered.map((item) => {
            const Icon = item.icon;
            const isRead = readIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => {
                  markAsRead(item.id);
                  onClose();
                  if (item.to) navigate(item.to);
                }}
                className={cn(
                  "flex items-start gap-3 p-3.5 transition cursor-pointer hover:bg-surface-muted/70",
                  !isRead && "bg-brand-50/30"
                )}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                    item.iconColor
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={cn("truncate text-xs font-bold", isRead ? "text-ink" : "text-brand-950 font-extrabold")}>
                      {item.title}
                    </p>
                    <span className="text-[10px] text-ink-soft shrink-0">{item.time}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft leading-relaxed line-clamp-2">
                    {item.message}
                  </p>
                </div>

                {!isRead && (
                  <span className="mt-1 h-2 w-2 rounded-full bg-brand-500 shrink-0" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="flex items-center justify-between border-t border-line bg-surface-muted/40 px-4 py-2 text-xs">
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-ink-soft hover:text-rose-600 transition"
          >
            <Trash2 className="h-3 w-3" /> Clear list
          </button>
          <span className="text-[11px] text-ink-soft">Click notification to view details</span>
        </div>
      )}
    </div>
  );
}
