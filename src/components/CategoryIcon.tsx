"use client";

import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Music,
  Package,
  Plane,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Utensils,
  Wallet,
  Zap,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Utensils,
  Car,
  Fuel,
  ShoppingBag,
  ShoppingCart,
  GraduationCap,
  Film,
  HeartPulse,
  Zap,
  Home,
  Plane,
  Sparkles,
  Package,
  Coffee,
  Smartphone,
  Dumbbell,
  Gift,
  BookOpen,
  Briefcase,
  Music,
  Wallet,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = ICON_MAP[name] ?? Package;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
