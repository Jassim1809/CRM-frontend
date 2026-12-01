import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Search, Bell, Menu, ChevronDown, User, LogOut, Sparkles } from "lucide-react";
import {
  Avatar,
  IconButton,
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
} from "../ui";
import { SearchModal } from "../common/SearchModal.jsx";
import { NotificationsPopover } from "../common/NotificationsPopover";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";

/* Centered text links — a subset of the primary nav, rendered in a white pill
   exactly like the reference top bar. */
const LINKS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/leads", label: "Leads" },
  { to: "/pipeline", label: "Pipeline" },
  { to: "/contacts", label: "Contacts" },
  { to: "/tasks", label: "Follow-ups" },
];

export function TopNav({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const notificationRef = useRef(null);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <header className="relative z-30 flex items-center gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 pr-2">
          <div className="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="hidden font-display text-lg font-bold text-ink sm:block">
            Nexus CRM
          </span>
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={onMenuClick}
          className="rounded-xl p-2 text-ink-soft hover:bg-surface-muted lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Centered nav pill */}
        <nav className="mx-auto hidden items-center gap-1 rounded-full bg-surface p-1.5 shadow-[var(--shadow-soft)] lg:flex">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-5 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-surface-muted text-ink shadow-sm"
                    : "text-ink-soft hover:text-ink"
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Right cluster */}
        <div className="relative ml-auto flex items-center gap-2">
          {/* Search Button */}
          <IconButton
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search CRM (Cmd+K)"
            className="inline-flex"
            title="Search CRM (Cmd+K)"
          >
            <Search className="h-[18px] w-[18px]" />
          </IconButton>

          {/* Notifications Button */}
          <div ref={notificationRef} className="relative">
            <IconButton
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Notifications"
              className={cn("relative transition", notificationsOpen && "bg-surface-muted text-ink")}
              title="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-surface animate-pulse" />
              )}
            </IconButton>

            {/* Notifications Dropdown Panel */}
            <NotificationsPopover
              open={notificationsOpen}
              onClose={() => setNotificationsOpen(false)}
              onUnreadCountChange={setUnreadCount}
              containerRef={notificationRef}
            />
          </div>

          {/* User Profile Dropdown */}
          <Dropdown
            trigger={
              <button className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 transition hover:bg-surface-muted">
                <Avatar name={user?.name} src={user?.avatar} size="sm" />
                <ChevronDown className="h-4 w-4 text-ink-soft" />
              </button>
            }
          >
            <DropdownLabel>{user?.email}</DropdownLabel>
            <DropdownSeparator />
            <DropdownItem onClick={() => navigate("/settings")}>
              <User className="h-4 w-4" /> Profile & settings
            </DropdownItem>
            <DropdownItem danger onClick={logout}>
              <LogOut className="h-4 w-4" /> Log out
            </DropdownItem>
          </Dropdown>
        </div>
      </header>

      {/* Global Spotlight Search Modal */}
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
