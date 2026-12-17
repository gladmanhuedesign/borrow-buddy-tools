import { ReactNode } from "react";
import { FormattedDescription } from "./FormattedDescription";
import { cn } from "@/lib/utils";

interface ToolSectionProps {
  title: string;
  text?: string | null | undefined;
  icon?: ReactNode;
  variant?: "default" | "warning";
  className?: string;
}

/**
 * Renders one structured tool section (heading + formatted body).
 * Returns null when there's nothing to show, so parent layouts can
 * just stack a list of <ToolSection /> instances unconditionally.
 */
export const ToolSection = ({
  title,
  text,
  icon,
  variant = "default",
  className,
}: ToolSectionProps) => {
  if (!text || !text.trim()) return null;

  return (
    <section
      className={cn(
        "space-y-2 rounded-card p-5 sm:p-6",
        variant === "warning" ? "bg-warning-soft" : "bg-card shadow-card",
        className
      )}
    >
      <h2
        className={cn(
          "flex items-center gap-2 text-lg font-bold",
          variant === "warning" ? "text-warning" : "text-foreground"
        )}
      >
        {icon}
        {title}
      </h2>
      <FormattedDescription text={text} />
    </section>
  );
};
