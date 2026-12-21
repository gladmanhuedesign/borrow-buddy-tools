import { CalendarPlus, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";
import { firstName } from "@/utils/approvedMoment";
import {
  downloadTextFile,
  pickupCalendarFile,
  pickupDayLabel,
} from "@/utils/calendarFile";
import { PARTS, calm } from "@/utils/motionTimings";
import { CheckDraw } from "./CheckDraw";

interface ApprovedMomentProps {
  requestId: string;
  toolName: string;
  toolPhotoUrl: string | null | undefined;
  ownerName: string;
  ownerAvatarUrl?: string | null | undefined;
  borrowerName: string;
  borrowerAvatarUrl?: string | null | undefined;
  /** The request's start date, "YYYY-MM-DD". */
  pickupDate: string;
  /** Play the moment (the first time the borrower sees the approval); otherwise the card is simply there. */
  animate: boolean;
  onMessage: () => void;
}

/** "Sam said yes": the tool travels from the owner to you, and the two next steps are one tap away. */
export const ApprovedMoment = ({
  requestId,
  toolName,
  toolPhotoUrl,
  ownerName,
  ownerAvatarUrl,
  borrowerName,
  borrowerAvatarUrl,
  pickupDate,
  animate,
  onMessage,
}: ApprovedMomentProps) => {
  const owner = firstName(ownerName);
  const parts = PARTS.requestApproved;

  const addToCalendar = () =>
    downloadTextFile(
      pickupCalendarFile({
        requestId,
        toolName,
        ownerName: owner,
        date: pickupDate,
      }),
      "hasit-pickup.ics",
      "text/calendar;charset=utf-8",
    );

  return (
    <section
      className={cn("rounded-card bg-brand-soft p-5", !animate && "calm-fade")}
      aria-label="Request approved"
      data-testid="approved-moment"
      data-animated={animate}
    >
      <div
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"
        aria-hidden="true"
      >
        <span className="flex flex-col items-center gap-1 text-xs font-semibold text-brand-strong">
          <UserAvatar
            displayName={ownerName}
            avatarUrl={ownerAvatarUrl}
            size="md"
          />
          {owner}
        </span>
        <span className="relative h-11">
          <span className="absolute inset-x-0 top-1/2 border-t-2 border-dotted border-brand/50" />
          <span
            className={cn(
              "absolute left-[calc(100%-2.75rem)] top-0 h-11 w-11 overflow-hidden rounded-xl bg-card shadow-card",
              animate && "calm-slide",
            )}
            style={animate ? calm(...parts.slide) : undefined}
          >
            {toolPhotoUrl && (
              <img
                src={toolPhotoUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </span>
        </span>
        <span className="flex flex-col items-center gap-1 text-xs font-semibold text-brand-strong">
          <span className="relative">
            {animate && (
              <span
                className="calm-burst absolute inset-0 rounded-full border-2 border-brand"
                style={calm(...parts.burst)}
              />
            )}
            <UserAvatar
              displayName={borrowerName}
              avatarUrl={borrowerAvatarUrl}
              size="md"
            />
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-brand-foreground">
              <CheckDraw
                className="h-3.5 w-3.5"
                style={animate ? calm(...parts.check) : { animation: "none" }}
              />
            </span>
          </span>
          You
        </span>
      </div>

      <p
        className={cn(
          "mt-4 text-lg font-extrabold text-foreground",
          animate && "calm-rise",
        )}
        style={animate ? calm(...parts.words) : undefined}
      >
        {owner} said yes · pick up {pickupDayLabel(pickupDate)}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-12 rounded-full"
          onClick={addToCalendar}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" /> Add to
          calendar
        </Button>
        <Button
          type="button"
          variant="action"
          className="h-12 rounded-full"
          onClick={onMessage}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Message{" "}
          {owner}
        </Button>
      </div>
    </section>
  );
};
