import { BatteryCharging, BatteryFull, Fuel, Plug, Wind, Wrench, type LucideIcon } from "lucide-react";
import { toolPowerSourceLabels } from "@/config/toolCategories";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  battery: BatteryFull,
  corded: Plug,
  manual: Wrench,
  gas: Fuel,
  pneumatic: Wind,
  hybrid: BatteryCharging,
};

interface PowerSourceIconProps {
  source?: string | null;
  /** Show the name next to the icon (tool page, forms). Tiles and lists show the icon only. */
  showLabel?: boolean;
  className?: string;
}

/**
 * The one place that turns a tool's power source into an icon.
 * Icon-only use keeps the name as a hover title and as screen-reader text.
 */
export const PowerSourceIcon = ({ source, showLabel = false, className }: PowerSourceIconProps) => {
  if (!source) return null;
  const label = toolPowerSourceLabels[source as keyof typeof toolPowerSourceLabels] || source;
  const Icon = icons[source];

  if (!Icon) return <span className={className}>{label}</span>;

  return (
    <span title={showLabel ? undefined : label} className={cn("inline-flex items-center gap-2", className)}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={showLabel ? undefined : "sr-only"}>{label}</span>
    </span>
  );
};
