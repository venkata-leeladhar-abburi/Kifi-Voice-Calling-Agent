import {
  BarChart3, BellRing, Building2, CalendarClock, CalendarDays, CalendarOff, CalendarPlus, LayoutDashboard,
  PhoneCall, Settings, Stethoscope, UserCog, UserPlus, Users, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; adminOnly?: boolean; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Front desk",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/book", label: "Book", icon: CalendarPlus },
      { href: "/walk-in", label: "Walk-in", icon: UserPlus },
      { href: "/schedule", label: "Doctor schedule", icon: CalendarClock },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/patients", label: "Patients", icon: Users },
      { href: "/calls", label: "Calls", icon: PhoneCall },
      { href: "/reminders", label: "Reminders", icon: BellRing },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Admin",
    adminOnly: true,
    items: [
      { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
      { href: "/admin/departments", label: "Departments", icon: Building2 },
      { href: "/admin/holidays", label: "Holidays", icon: CalendarOff },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/staff", label: "Staff", icon: UserCog },
    ],
  },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
