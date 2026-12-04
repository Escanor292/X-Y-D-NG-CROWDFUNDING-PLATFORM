export function chatRecordId(record: { id?: string; _id?: unknown } | null | undefined): string {
  if (!record) return "";
  if (typeof record.id === "string" && record.id) return record.id;
  if (typeof record._id === "string" && record._id && record._id !== "[object Object]") return record._id;
  if (record._id && typeof record._id === "object" && "toString" in record._id) {
    const value = String((record._id as { toString: () => string }).toString());
    if (value && value !== "[object Object]") return value;
  }
  return "";
}
