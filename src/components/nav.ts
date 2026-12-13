import { BedDouble, CalendarClock, ClipboardList, HeartPulse, IndianRupee, LayoutDashboard, LineChart, Pill, Settings, UserCog, Users, PhoneCall, HandHeart, Building2, type LucideIcon } from "lucide-react";
import type { TKey } from "@/lib/i18n";

export const NAV: { key: TKey; href: string; icon: LucideIcon }[] = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "patients", href: "/patients", icon: Users },
  { key: "admissions", href: "/admissions", icon: BedDouble },
  { key: "counselling", href: "/counselling", icon: CalendarClock },
  { key: "treatment", href: "/treatment", icon: ClipboardList },
  { key: "dailyCare", href: "/daily-care", icon: HeartPulse },
  { key: "medicines", href: "/medicines", icon: Pill },
  { key: "billing", href: "/billing", icon: IndianRupee },
  { key: "followUps", href: "/follow-ups", icon: PhoneCall },
  { key: "family", href: "/family", icon: HandHeart },
  { key: "reports", href: "/reports", icon: LineChart },
  { key: "staff", href: "/staff", icon: UserCog },
  { key: "settings", href: "/settings", icon: Settings },
  { key: "centres", href: "/centres", icon: Building2 },
];
