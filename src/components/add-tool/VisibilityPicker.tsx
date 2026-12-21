import { useId, useState } from "react";
import { Users } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

export interface GroupOption {
  id: string;
  name: string;
}

interface VisibilityPickerProps {
  groups: GroupOption[];
  /** Groups this tool is hidden from. */
  hidden: string[];
  onChange: (hidden: string[]) => void;
}

/** "Who can see it": all of the person's groups unless they untick some. */
export const VisibilityPicker = ({ groups, hidden, onChange }: VisibilityPickerProps) => {
  const [editing, setEditing] = useState(false);
  const listId = useId();
  const visible = groups.filter((group) => !hidden.includes(group.id)).length;

  const summary =
    groups.length === 0
      ? "Only you, until you join a group"
      : visible === groups.length
        ? groups.length === 1
          ? "Your 1 group"
          : `All ${groups.length} groups`
        : visible === 0
          ? "Only you"
          : `${visible} of ${groups.length} groups`;

  return (
    <div className="rounded-2xl bg-card p-4 shadow-card">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Users className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <p className="min-w-0 font-semibold">{summary}</p>
        {groups.length > 0 && (
          <button
            type="button"
            aria-expanded={editing}
            aria-controls={listId}
            onClick={() => setEditing((value) => !value)}
            className="min-h-11 rounded-md px-1 text-sm font-semibold text-brand-strong underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            {editing ? "Done" : "Change"}
          </button>
        )}
      </div>
      {editing && (
        <ul id={listId} className="mt-2 space-y-1">
          {groups.map((group) => {
            const checked = !hidden.includes(group.id);
            return (
              <li key={group.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-1">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(next) =>
                      onChange(next ? hidden.filter((id) => id !== group.id) : [...hidden, group.id])
                    }
                  />
                  <span className="text-sm">{group.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
