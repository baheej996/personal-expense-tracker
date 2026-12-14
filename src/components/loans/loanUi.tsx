import { formatINR } from "@/lib/format";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function PersonAvatar({
  name,
  className = "h-10 w-10 bg-slate-100 text-slate-600",
}: {
  name: string;
  className?: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full text-sm font-semibold ${className}`}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </div>
  );
}

/** Opens WhatsApp (or its share sheet) with a polite payment reminder. */
export function buildReminderLink(person: string, amount: number): string {
  const text = `Hi ${person}, just a friendly reminder that ${formatINR(amount)} is pending from your side. Thanks!`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
