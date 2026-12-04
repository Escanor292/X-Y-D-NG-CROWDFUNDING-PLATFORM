import { NextRequest, NextResponse } from "next/server";
import { getDirections, type GoongVehicle } from "@/lib/goong";

const VEHICLES: GoongVehicle[] = ["car", "bike", "truck", "taxi"];

function parsePoint(raw: string | null): [number, number] | null {
  if (!raw) return null;
  const [latRaw, lngRaw] = raw.split(",");
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = parsePoint(searchParams.get("origin"));
  const destination = parsePoint(searchParams.get("destination"));
  const vehicleParam = (searchParams.get("vehicle") || "car") as GoongVehicle;
  const vehicle = VEHICLES.includes(vehicleParam) ? vehicleParam : "car";

  if (!origin || !destination) {
    return NextResponse.json(
      { error: "Cần origin và destination dạng lat,lng" },
      { status: 400 },
    );
  }

  const route = await getDirections(origin, destination, vehicle);
  return NextResponse.json({ route });
}
