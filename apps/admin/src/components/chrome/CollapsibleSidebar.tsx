import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/next-compat";
import { usePathname } from "@/lib/next-compat";
import { resources } from "@/resources";
import { brand } from "@repo/shared/brand";
import { useLogout } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { useModules } from "@/hooks/use-modules";
import {
  getIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LayoutGrid,
  Activity,
  MessageSquare,
  Bell,
  Settings,
  TrendingUp,
  Shield,
  ShieldCheck,
  Webhook,
  User as UserIcon,
  LogOut,
} from "@/lib/icons";
import type { User } from "@repo/shared/types";

// GRIT_CLI_VERSION is the scaffold version that generated this file.
// Surfaced in the sidebar footer so the user can quickly see what Grit
// release their dashboard was built from. Update by re-scaffolding or
// hand-bumping if you carry framework patches locally.
const GRIT_CLI_VERSION = "v3.90.0";

// Internal nav block — pages that exist for every Grit app regardless of
// which resources were generated. Kept out of the resources registry so
// developers don't accidentally remove them when editing resources.ts.
// Typed as NavEntry[] so items can carry a "requires" permission and be
// gated — otherwise these show for every signed-in user regardless of role.
const INTERNAL_NAV: readonly NavEntry[] = [
  // The audit/activity log is admin-facing — gate on audit.view.
  { href: "/system/activity",      label: "Activity",      iconKey: "Activity",       adminOnly: false, module: "audit", requires: "audit.view" },
  // Ticket triage is an admin surface.
  { href: "/system/support",       label: "Support",       iconKey: "MessageSquare",  adminOnly: true },
  // A user's own notifications — fine to show to any signed-in user.
  { href: "/system/notifications", label: "Notifications", iconKey: "Bell",           adminOnly: false },
];

// v3.31.5: dedicated SYSTEM section for admin-only operational surfaces.
// Health / Performance / Security live here so they're one click away
// during an incident — the System hub at /system still aggregates every
// surface for the broader browse case.
type NavEntry = {
  href: string;
  label: string;
  iconKey: string;
  adminOnly: boolean;
  /** Permission required to see this item, e.g. "roles.view". Optional. */
  requires?: string;
  /** Optional module this item belongs to; hidden when that module is off. */
  module?: string;
};

const SYSTEM_NAV: readonly NavEntry[] = [
  { href: "/settings/dashboard", label: "Dashboard settings", iconKey: "Settings",    adminOnly: true },
  { href: "/system/health",       label: "System Health", iconKey: "ActivityIcon", adminOnly: true },
  { href: "/system/performance",  label: "Performance",   iconKey: "TrendingUp",   adminOnly: true },
  { href: "/system/roles",        label: "Roles & permissions", iconKey: "ShieldCheck", adminOnly: true, requires: "roles.view" },
  { href: "/system/security",     label: "Security",      iconKey: "Shield",       adminOnly: true },
  { href: "/system",              label: "System Hub",    iconKey: "LayoutGrid",   adminOnly: true },
  { href: "/system/access-reviews", label: "Access Reviews", iconKey: "UserCheck", adminOnly: true },
  // grit:nav:system
] as const;

// Every iconKey used in SYSTEM_NAV / INTERNAL_NAV must have an entry here, or
// the link renders with no icon (that's how "Roles & permissions" lost its
// ShieldCheck). Keep distinct icons per link so two entries don't look alike.
const INTERNAL_ICON: Record<string, React.ReactNode> = {
  Activity: <Activity className="h-5 w-5" />,
  ActivityIcon: <Activity className="h-5 w-5" />,
  MessageSquare: <MessageSquare className="h-5 w-5" />,
  Bell: <Bell className="h-5 w-5" />,
  Settings: <Settings className="h-5 w-5" />,
  TrendingUp: <TrendingUp className="h-5 w-5" />,
  Shield: <Shield className="h-5 w-5" />,
  ShieldCheck: <ShieldCheck className="h-5 w-5" />,
  LayoutGrid: <LayoutGrid className="h-5 w-5" />,
  Webhook: <Webhook className="h-5 w-5" />,
};

interface SidebarProps {
  user: User;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

/**
 * Collapsible left sidebar. Three vertical zones:
 *
 *   ┌──────────────────────┐
 *   │  [logo]      [<]     │  ← brand + collapse chevron (fixed)
 *   ├──────────────────────┤
 *   │  > Dashboard         │
 *   │  > Resource A        │  ← scrollable nav (overflow-y-auto)
 *   │  > Internal section  │
 *   │  ...                 │
 *   ├──────────────────────┤
 *   │  [avatar] Name +     │  ← rich user menu + version (sticky bottom)
 *   │           email      │
 *   └──────────────────────┘
 */
export function CollapsibleSidebar({
  user,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const isAdmin = user.role === "ADMIN" || user.role === "EDITOR";
  const toggle = (key: string) => setExpandedGroups((p) => ({ ...p, [key]: !p[key] }));

  useEffect(() => {
    resources.forEach((r) => {
      if (r.group && pathname.startsWith("/" + r.slug)) {
        setExpandedGroups((p) => ({ ...p, [r.group as string]: true }));
      }
    });
  }, [pathname]);

  const { can, isLoading: permsLoading } = usePermissions();
  const { moduleEnabled } = useModules();

  // Permission gating, on top of the adminOnly check.
  //
  // Only applied once permissions have loaded: can() fails closed while the
  // request is in flight, so filtering during load would briefly blank items an
  // admin is entitled to. This is a UX layer either way — every route is
  // enforced server-side.
  //
  // Every generated resource registers a "<slug>.view" permission (feature key
  // == slug), so a user who was granted, say, only Categories and Products sees
  // exactly those two in the nav — not the whole catalog. Super-admins short-
  // circuit inside can(), so they still see everything.
  const visibleResources = resources.filter(
    (r) => !r.hidden && (!r.adminOnly || isAdmin) && (permsLoading || can(r.slug + ".view"))
  );
  const visibleInternal = INTERNAL_NAV.filter(
    (r) =>
      (!r.adminOnly || isAdmin) &&
      (!r.requires || permsLoading || can(r.requires)) &&
      (!r.module || moduleEnabled(r.module))
  );
  const visibleSystem = SYSTEM_NAV.filter(
    (r) =>
      (!r.adminOnly || isAdmin) &&
      (!r.requires || permsLoading || can(r.requires)) &&
      (!r.module || moduleEnabled(r.module))
  );

  const groups: Record<string, typeof resources> = { _root: [] };
  for (const r of visibleResources) {
    const key = r.group || "_root";
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={
          "fixed top-0 left-0 z-40 flex h-screen flex-col border-r border-border bg-bg-secondary transition-all duration-200 " +
          (collapsed ? "w-16 " : "w-64 ") +
          (mobileOpen ? "translate-x-0 " : "-translate-x-full md:translate-x-0 ")
        }
      >
        {/* Brand row — fixed at top */}
        <div className="relative flex h-16 items-center border-b border-border px-3 shrink-0">
          <Link href="/dashboard" className="flex flex-1 items-center gap-2 overflow-hidden">
            <BrandMark collapsed={collapsed} />
            {!collapsed && (
              <span className="truncate text-base font-bold text-foreground">
                {brand.name}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute -right-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-bg-elevated text-text-secondary shadow-sm hover:text-foreground md:flex"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Nav — scrollable middle zone. flex-1 + min-h-0 makes it scroll
            instead of pushing the footer off-screen when there are many
            items. Custom scrollbar styles keep the rail subtle. */}
        <nav className="flex-1 min-h-0 space-y-1 overflow-y-auto px-2 py-3 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
          <SidebarLink
            href="/dashboard"
            icon={<LayoutDashboard className="h-5 w-5" />}
            label="Dashboard"
            active={pathname === "/dashboard"}
            collapsed={collapsed}
            onClick={onMobileClose}
          />

          {groups._root.map((r) => {
            const Icon = getIcon(r.icon);
            return (
              <SidebarLink
                key={r.slug}
                href={"/resources/" + r.slug}
                icon={<Icon className="h-5 w-5" />}
                label={r.label?.plural ?? r.name}
                active={pathname.startsWith("/resources/" + r.slug)}
                collapsed={collapsed}
                onClick={onMobileClose}
              />
            );
          })}

          {Object.entries(groups)
            .filter(([k]) => k !== "_root")
            .map(([groupName, items]) => (
              <div key={groupName} className="pt-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggle(groupName)}
                    className="flex w-full items-center justify-between rounded px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-text-secondary"
                  >
                    <span>{groupName}</span>
                    <ChevronDown
                      className={
                        "h-3.5 w-3.5 transition-transform " +
                        (expandedGroups[groupName] ? "rotate-0" : "-rotate-90")
                      }
                    />
                  </button>
                )}
                {(collapsed || expandedGroups[groupName]) && items.map((r) => {
                  const Icon = getIcon(r.icon);
                  return (
                    <SidebarLink
                      key={r.slug}
                      href={"/resources/" + r.slug}
                      icon={<Icon className="h-5 w-5" />}
                      label={r.label?.plural ?? r.name}
                      active={pathname.startsWith("/resources/" + r.slug)}
                      collapsed={collapsed}
                      onClick={onMobileClose}
                    />
                  );
                })}
              </div>
            ))}

          {/* Internal section — Activity / Support / Notifications. */}
          <div className="pt-3">
            {!collapsed && (
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Internal
              </p>
            )}
            {visibleInternal.map((r) => (
              <SidebarLink
                key={r.href}
                href={r.href}
                icon={INTERNAL_ICON[r.iconKey]}
                label={r.label}
                active={pathname.startsWith(r.href)}
                collapsed={collapsed}
                onClick={onMobileClose}
              />
            ))}
          </div>

          {/* System section — admin-only operational surfaces (Health,
              Performance, Security, hub). Active-state uses the full path
              so /system/security highlights without /system also lighting up. */}
          {visibleSystem.length > 0 && (
            <div className="pt-3">
              {!collapsed && (
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  System
                </p>
              )}
              {visibleSystem.map((r) => (
                <SidebarLink
                  key={r.href}
                  href={r.href}
                  icon={INTERNAL_ICON[r.iconKey]}
                  label={r.label}
                  active={r.href === "/system" ? pathname === "/system" : pathname.startsWith(r.href)}
                  collapsed={collapsed}
                  onClick={onMobileClose}
                />
              ))}
            </div>
          )}
        </nav>

        {/* Footer — sticky bottom: rich user menu + grit version */}
        <SidebarUserMenu user={user} collapsed={collapsed} />
      </aside>
    </>
  );
}

// SidebarUserMenu — sits at the bottom of the sidebar. Click to pop a
// menu with profile / billing / activity / logout. When collapsed shows
// just the avatar + indicator dot. Mirrors the top-right UserMenu but
// renders with the user's name/email visible inline.
function SidebarUserMenu({ user, collapsed }: { user: User; collapsed: boolean }) {
  const { mutate: logout } = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const initials = ((user.first_name?.[0] || "") + (user.last_name?.[0] || "")).toUpperCase() || "U";
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ") || "User";

  return (
    <div ref={ref} className="relative border-t border-border shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open account menu"
        className={
          "flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-bg-hover " +
          (collapsed ? "justify-center" : "")
        }
      >
        <span
          className={
            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full overflow-hidden ring-2 ring-accent/30 bg-bg-elevated text-sm font-semibold text-foreground"
          }
        >
          {user.avatar ? (
            <img src={user.avatar} alt={fullName} className="h-full w-full object-cover" />
          ) : initials}
        </span>
        {!collapsed && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-foreground">{fullName}</span>
            <span className="block truncate text-xs text-text-muted">{user.email}</span>
          </span>
        )}
        {!collapsed && (
          <ChevronDown className={"h-3.5 w-3.5 text-text-muted transition-transform " + (open ? "rotate-180" : "")} />
        )}
      </button>

      {open && (
        <div className="absolute bottom-full left-2 right-2 mb-2 overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-xl">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-semibold text-foreground truncate">{fullName}</p>
            <p className="text-xs text-text-muted truncate">{user.email}</p>
          </div>
          <nav className="py-1 text-sm">
            <Link
              href="/system/activity"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-text-secondary hover:bg-bg-hover hover:text-foreground"
            >
              <Activity className="h-4 w-4" />
              User Activity
            </Link>
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-text-secondary hover:bg-bg-hover hover:text-foreground"
            >
              <UserIcon className="h-4 w-4" />
              Profile
            </Link>
            <button
              type="button"
              onClick={() => { setOpen(false); logout(); }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-text-secondary hover:bg-bg-hover hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </nav>
          {!collapsed && (
            <div className="border-t border-border px-4 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wide text-text-muted">Grit {GRIT_CLI_VERSION}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BrandMark({ collapsed }: { collapsed: boolean }) {
  const src = collapsed ? (brand.logo.mark || brand.logo.image) : (brand.logo.image || brand.logo.mark);

  if (src) {
    return (
      <img
        src={src}
        alt={brand.name}
        className={collapsed ? "h-8 w-8 object-contain" : "h-8 w-auto object-contain"}
      />
    );
  }

  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white font-bold text-sm">
      {brand.logo.text}
    </span>
  );
}

interface LinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  collapsed: boolean;
  onClick?: () => void;
}

function SidebarLink({ href, icon, label, active, collapsed, onClick }: LinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={
        "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors " +
        (active
          ? "bg-accent/10 text-accent"
          : "text-text-secondary hover:bg-bg-hover hover:text-foreground")
      }
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}
