/** The chip a tool's own status shows. A status this build does not know is shown as it is. */
export function toolStatusChip(status: string): { label: string; tone: "plain" | "warning" | "brand" } {
  if (status === "available") return { label: "Available", tone: "plain" };
  if (status === "borrowed") return { label: "Lent out", tone: "warning" };
  if (status === "unavailable") return { label: "Unavailable", tone: "plain" };
  const words = status.replace(/_/g, " ");
  return { label: words.charAt(0).toUpperCase() + words.slice(1), tone: "plain" };
}
