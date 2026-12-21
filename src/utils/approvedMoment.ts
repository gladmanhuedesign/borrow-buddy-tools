export interface ApprovalNotice {
  id: string;
  type: string;
  read: boolean;
  data: unknown;
}

const requestIdOf = (data: unknown) =>
  data && typeof data === "object" && "request_id" in data
    ? (data as { request_id?: unknown }).request_id
    : undefined;

/**
 * The approval the borrower has not seen yet for this request, if any.
 * The "approved" moment plays once for it and then it is marked as read.
 */
export const unseenApproval = ({
  notifications,
  requestId,
  userId,
  requesterId,
  status,
}: {
  notifications: ApprovalNotice[];
  requestId: string | undefined;
  userId: string | undefined;
  requesterId: string | null | undefined;
  /** The request's status as last loaded; an approval can arrive while it still says pending. */
  status: string | undefined;
}): string | null => {
  if (!requestId || !userId || userId !== requesterId) return null;
  if (status !== "approved" && status !== "pending") return null;
  const notice = notifications.find(
    (item) =>
      item.type === "request_approved" &&
      !item.read &&
      requestIdOf(item.data) === requestId,
  );
  return notice?.id ?? null;
};

export const firstName = (displayName: string | null | undefined) =>
  displayName?.trim().split(/\s+/)[0] || "The owner";
