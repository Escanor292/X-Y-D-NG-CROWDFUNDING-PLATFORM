export const MAX_SAVED_ADDRESSES = 5;

export type SavedAddress = {
  id: string;
  line: string;
  isDefault: boolean;
  isPublic: boolean;
};

export function normalizeAddressLine(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function oneDefault(rows: SavedAddress[], defaultId: string | null): SavedAddress[] {
  const chosen = defaultId && rows.some((row) => row.id === defaultId)
    ? defaultId
    : rows[0]?.id ?? null;
  return rows.map((row) => ({ ...row, isDefault: row.id === chosen }));
}

export function defaultAddressLine(rows: SavedAddress[]): string | null {
  return rows.find((row) => row.isDefault)?.line ?? null;
}

export function addSavedAddress(
  rows: SavedAddress[],
  line: unknown,
  options: { id: string; isPublic?: boolean; makeDefault?: boolean },
): { ok: true; rows: SavedAddress[] } | { ok: false; error: string } {
  const normalized = normalizeAddressLine(line);
  if (!normalized) return { ok: false, error: "Please enter an address" };
  if (rows.some((row) => row.line === normalized)) {
    return { ok: false, error: "This address is already on your profile" };
  }
  if (rows.length >= MAX_SAVED_ADDRESSES) {
    return { ok: false, error: "Trang cá nhân chỉ lưu tối đa 5 địa chỉ" };
  }
  const makeDefault = options.makeDefault === true || rows.length === 0 || !rows.some((row) => row.isDefault);
  const next = oneDefault([
    ...rows,
    {
      id: options.id,
      line: normalized,
      isDefault: false,
      isPublic: options.isPublic === true,
    },
  ], makeDefault ? options.id : (rows.find((row) => row.isDefault)?.id ?? options.id));
  return { ok: true, rows: next };
}

export function updateSavedAddress(
  rows: SavedAddress[],
  id: string,
  patch: { line?: unknown; isPublic?: boolean; makeDefault?: boolean },
): { ok: true; rows: SavedAddress[] } | { ok: false; error: string } {
  const current = rows.find((row) => row.id === id);
  if (!current) return { ok: false, error: "Address not found" };
  let line = current.line;
  if (patch.line !== undefined) {
    line = normalizeAddressLine(patch.line);
    if (!line) return { ok: false, error: "Please enter an address" };
    if (rows.some((row) => row.id !== id && row.line === line)) {
      return { ok: false, error: "This address is already on your profile" };
    }
  }
  const edited = rows.map((row) => (row.id === id ? { ...row, line, isPublic: patch.isPublic ?? row.isPublic } : row));
  if (patch.makeDefault) return { ok: true, rows: oneDefault(edited, id) };
  if (!edited.some((row) => row.isDefault)) return { ok: true, rows: oneDefault(edited, id) };
  return { ok: true, rows: edited };
}

export function removeSavedAddress(
  rows: SavedAddress[],
  id: string,
): { ok: true; rows: SavedAddress[] } | { ok: false; error: string } {
  const current = rows.find((row) => row.id === id);
  if (!current) return { ok: false, error: "Address not found" };
  const rest = rows.filter((row) => row.id !== id);
  if (current.isDefault) return { ok: true, rows: oneDefault(rest, rest[0]?.id ?? null) };
  return { ok: true, rows: rest };
}
