import { describe, expect, it } from "vitest";
import { firstName, unseenApproval } from "./approvedMoment";

const notice = {
  id: "n1",
  type: "request_approved",
  read: false,
  data: { request_id: "r1", tool_id: "t1" },
};
const base = {
  notifications: [notice],
  requestId: "r1",
  userId: "borrower",
  requesterId: "borrower",
  status: "approved",
};

describe("approved moment", () => {
  it("plays for the borrower's unread approval of this request", () => {
    expect(unseenApproval(base)).toBe("n1");
  });

  it("plays when the approval arrives while the page still says pending", () => {
    expect(unseenApproval({ ...base, status: "pending" })).toBe("n1");
  });

  it("does not play twice", () => {
    expect(
      unseenApproval({ ...base, notifications: [{ ...notice, read: true }] }),
    ).toBeNull();
  });

  it("does not play for the owner", () => {
    expect(unseenApproval({ ...base, userId: "owner" })).toBeNull();
  });

  it("ignores other requests and other kinds of notice", () => {
    expect(unseenApproval({ ...base, requestId: "r2" })).toBeNull();
    expect(
      unseenApproval({
        ...base,
        notifications: [{ ...notice, type: "request_denied" }],
      }),
    ).toBeNull();
  });

  it("does not play once the loan has moved on", () => {
    expect(unseenApproval({ ...base, status: "picked_up" })).toBeNull();
    expect(unseenApproval({ ...base, status: "canceled" })).toBeNull();
  });

  it("uses the first name", () => {
    expect(firstName("Sam Carter")).toBe("Sam");
    expect(firstName(null)).toBe("The owner");
  });
});
