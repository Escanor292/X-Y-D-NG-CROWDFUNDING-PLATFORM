import { v2 as cloudinary } from "cloudinary";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { readIntegrationSettings } from "@/lib/integration-settings";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await readIntegrationSettings();
    const cloudName = settings.cloudinaryCloudName;
    const apiKey = settings.cloudinaryApiKey;
    const apiSecret = settings.cloudinaryApiSecret;

    if (!cloudName || !apiKey || !apiSecret) {
      console.error("[CLOUDINARY_CONFIG_ERROR] Missing Cloudinary credentials");
      return NextResponse.json({
        error: "Upload service not configured. Please contact administrator."
      }, { status: 500 });
    }

    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const purpose = String(formData.get("purpose") || "").trim().toLowerCase();
    const isKyc = purpose === "kyc";

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const validImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    const validVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    const isVideo = file.type.startsWith('video/');
    const validTypes = [...validImageTypes, ...validVideoTypes];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json({
        error: isVideo
          ? "Invalid video type. Only MP4, WEBM, and MOV are allowed."
          : "Invalid file type. Only JPEG, PNG, WEBP, GIF, MP4, WEBM, and MOV are allowed."
      }, { status: 400 });
    }

    const maxSize = isVideo ? 30 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({
        error: `File too large. Maximum size is ${isVideo ? '30MB' : '5MB'}.`
      }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaderId = String((session.user as { id?: string }).id || "user").replace(/[^a-zA-Z0-9_-]/g, "");
    const result: any = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: "auto",
          folder: isKyc ? `crowdfund-vn-kyc/${uploaderId}` : "crowdfund-vn",
          type: isKyc ? "authenticated" : "upload",
          transformation: isVideo
            ? [
                { width: 1280, crop: "limit" },
                { quality: "auto:good" },
              ]
            : [
                { width: 1920, height: 1080, crop: "limit" },
                { quality: "auto:good" },
                { fetch_format: "auto" }
              ],
          flags: isVideo ? "video" : undefined,
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(buffer);
    });

    const resolvedUrl = isKyc
      ? `/api/admin/kyc/media?publicId=${encodeURIComponent(result.public_id)}`
      : result.secure_url;

    return NextResponse.json({
      secure_url: resolvedUrl,
      url: resolvedUrl,
      publicId: result.public_id,
      authenticated: isKyc,
      width: result.width,
      height: result.height,
      format: result.format
    });
  } catch (error: any) {
    console.error("[CLOUDINARY_UPLOAD_ERROR]", error);
    return NextResponse.json({
      error: error.message || "Upload failed. Please try again."
    }, { status: 500 });
  }
}
