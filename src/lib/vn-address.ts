import rows from "@/data/vn-address-2025.json";

type Province = { name: string; wards: string[] };

const provinces = rows as Province[];
const byName = new Map(provinces.map((province) => [province.name, province]));
const FIRST = [
  "Thành phố Hà Nội",
  "Thành phố Hồ Chí Minh",
  "Thành phố Hải Phòng",
  "Thành phố Đà Nẵng",
  "Thành phố Cần Thơ",
  "Thành phố Huế",
];

export const ADDRESS_MAX_CHARS = 1000;

export function listProvinces() {
  const names = provinces.map((province) => province.name);
  const rest = names.filter((name) => !FIRST.includes(name)).sort((a, b) => a.localeCompare(b, "vi"));
  return [...FIRST.filter((name) => byName.has(name)), ...rest];
}

export function listWards(province: string) {
  return byName.get(province)?.wards ?? [];
}

export function foldAddress(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
}

export function parseAddressLine(value: unknown):
  | { ok: true; line: string; street: string; ward: string; province: string }
  | { ok: false; error: string } {
  if (typeof value !== "string") return { ok: false, error: "Enter the street number and name, then choose a ward and a province or city" };
  const line = value.normalize("NFC").trim().replace(/[ \t]+/g, " ");
  const length = [...line].length;
  if (length > ADDRESS_MAX_CHARS) {
    return { ok: false, error: `Address is ${length} characters. Maximum is ${ADDRESS_MAX_CHARS} characters.` };
  }
  const parts = line.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 3) {
    return { ok: false, error: "Enter the street number and name, then choose a ward and a province or city" };
  }
  const province = parts[parts.length - 1];
  const ward = parts[parts.length - 2];
  const street = parts.slice(0, -2).join(", ");
  const provinceRow = byName.get(province);
  if (!provinceRow) return { ok: false, error: "Select a province or city from the list" };
  if (!provinceRow.wards.includes(ward)) return { ok: false, error: "Ward/commune is not in the selected province or city" };
  if ([...street].length < 3) return { ok: false, error: "Enter the street number and street name" };
  return { ok: true, line: `${street}, ${ward}, ${province}`, street, ward, province };
}

export function storedAddress(value: unknown, label: string):
  | { ok: true; line: string | null }
  | { ok: false; error: string } {
  if (typeof value !== "string" || !value.trim()) return { ok: true, line: null };
  const parsed = parseAddressLine(value);
  if (!parsed.ok) return { ok: false, error: `${label}: ${parsed.error}` };
  return { ok: true, line: parsed.line };
}

function stripAdminPrefix(value: string): string {
  return foldAddress(value)
    .replace(/^(thanh pho|tinh|tp\.?|quan|huyen|thi xa|phuong|xa|thi tran)\s+/i, "")
    .trim();
}

export function matchAdminUnitsFromText(
  description: string,
  compound?: { province?: string; commune?: string; district?: string },
  mainText?: string
): { province: string; ward: string; street: string } {
  const parts = description
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  // 1. Match Province
  let matchedProvince = "";
  const provinceCandidates = [compound?.province, ...parts.slice().reverse()].filter(Boolean) as string[];
  for (const candidate of provinceCandidates) {
    const target = stripAdminPrefix(candidate);
    if (!target) continue;
    const found = provinces.find((p) => {
      const pNorm = stripAdminPrefix(p.name);
      return pNorm === target || (target.length >= 4 && (pNorm.includes(target) || target.includes(pNorm)));
    });
    if (found) {
      matchedProvince = found.name;
      break;
    }
  }

  // 2. Match Ward/Commune within matched Province
  let matchedWard = "";
  if (matchedProvince) {
    const wards = listWards(matchedProvince);
    const wardCandidates = [compound?.commune, ...parts].filter(Boolean) as string[];
    for (const candidate of wardCandidates) {
      const target = stripAdminPrefix(candidate);
      if (!target || target.length < 2) continue;
      const found = wards.find((w) => stripAdminPrefix(w) === target);
      if (found) {
        matchedWard = found;
        break;
      }
    }
  }

  // 3. Extract street
  const street = (mainText || parts[0] || "").normalize("NFC").trim();
  return { province: matchedProvince, ward: matchedWard, street };
}
