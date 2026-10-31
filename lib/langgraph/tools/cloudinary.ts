import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getCloudinary } from "@/lib/cloudinary/client";

const UploadResourceType = z.enum(["image", "video", "raw", "auto"]);
const AssetResourceType = z.enum(["image", "video", "raw"]);

export const uploadIntakeFile = tool(
  async ({
    source,
    folder,
    resourceType,
  }: {
    source: string;
    folder?: string;
    resourceType?: z.infer<typeof UploadResourceType>;
  }) => {
    const cloudinary = getCloudinary();
    const result = await cloudinary.uploader.upload(source, {
      folder: folder ?? "psychedocs/intake",
      resource_type: resourceType ?? "auto",
    });
    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
    };
  },
  {
    name: "upload_intake_file",
    description:
      "Upload a one-time onboarding intake file (report image/PDF or voice recording) to Cloudinary. Accepts a local path, remote URL, or base64 data URI. Returns the secure URL and public id.",
    schema: z.object({
      source: z
        .string()
        .describe("File to upload: local path, remote URL, or base64 data URI"),
      folder: z
        .string()
        .optional()
        .describe("Cloudinary folder; defaults to psychedocs/intake"),
      resourceType: UploadResourceType.optional(),
    }),
  },
);

export const getCloudinaryAsset = tool(
  async ({
    publicId,
    resourceType,
  }: {
    publicId: string;
    resourceType?: z.infer<typeof AssetResourceType>;
  }) => {
    const cloudinary = getCloudinary();
    const result = await cloudinary.api.resource(publicId, {
      resource_type: resourceType ?? "image",
    });
    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
      createdAt: result.created_at,
    };
  },
  {
    name: "get_cloudinary_asset",
    description:
      "Fetch a stored Cloudinary asset's metadata and secure URL by public id, so downstream tools (extract_document_text, transcribe_voice) can process it.",
    schema: z.object({
      publicId: z.string(),
      resourceType: AssetResourceType.optional(),
    }),
  },
);

export const deleteCloudinaryAsset = tool(
  async ({
    publicId,
    resourceType,
  }: {
    publicId: string;
    resourceType?: z.infer<typeof AssetResourceType>;
  }) => {
    const cloudinary = getCloudinary();
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType ?? "image",
    });
    return { publicId, result: result.result };
  },
  {
    name: "delete_cloudinary_asset",
    description:
      "Delete a Cloudinary asset by public id. Used for retries and one-time-upload cleanup.",
    schema: z.object({
      publicId: z.string(),
      resourceType: AssetResourceType.optional(),
    }),
  },
);

export const cloudinaryTools = [
  uploadIntakeFile,
  getCloudinaryAsset,
  deleteCloudinaryAsset,
];
