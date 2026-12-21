/** The request a notification points at, from its payload. */
export function requestIdFrom(data: unknown): string | null {
  const record = (data ?? {}) as { requestId?: unknown; body?: { requestId?: unknown } };
  const id = record.requestId ?? record.body?.requestId;
  return typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}
