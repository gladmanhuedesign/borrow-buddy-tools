import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useToolTypes } from "@/hooks/useToolTypes";

interface ToolTypeSelectProps {
  value?: string | null | undefined;
  onChange: (slug: string | undefined) => void;
  placeholder?: string;
  /** Slugs that cannot be picked (e.g. already on the checklist). */
  excluded?: string[];
  /** Show a clear button when a value is selected. */
  clearable?: boolean;
  id?: string;
}

/** Searchable picker over the shared list of standard tool types. */
export const ToolTypeSelect = ({
  value,
  onChange,
  placeholder = "Select a tool type",
  excluded = [],
  clearable = true,
  id,
}: ToolTypeSelectProps) => {
  const [open, setOpen] = useState(false);
  const { toolTypes, isLoading, labelFor } = useToolTypes();
  const options = toolTypes.filter((t) => !excluded.includes(t.slug));

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn("h-11 w-full justify-between rounded-lg border-input bg-card px-3 font-normal shadow-none", !value && "text-muted-foreground")}
          >
            <span className="truncate">{value ? labelFor(value) || value : placeholder}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-[240px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search tool types..." />
            <CommandList>
              <CommandEmpty>{isLoading ? "Loading..." : "No tool type found."}</CommandEmpty>
              <CommandGroup>
                {options.map((t) => (
                  <CommandItem
                    key={t.slug}
                    value={t.label}
                    onSelect={() => {
                      onChange(t.slug);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === t.slug ? "opacity-100" : "opacity-0")} />
                    {t.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Clear tool type"
          onClick={() => onChange(undefined)}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};
