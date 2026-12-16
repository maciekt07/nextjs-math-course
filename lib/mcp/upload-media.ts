import "server-only";

import type { MCPPluginConfig } from "@payloadcms/plugin-mcp";
import sharp from "sharp";
import z from "zod-v3";

// TODO: base64 is not very token efficient for agents, but mcp plugin has no direct upload support

// https://github.com/payloadcms/payload/issues/18286#issuecomment-5890016911

type MCPTool = NonNullable<
  NonNullable<MCPPluginConfig["mcp"]>["tools"]
>[number];

type MediaCollectionSlug = "media-public" | "media-private" | "posters";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_BASE64_CHARS = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;

const supportedImageFormats = {
  avif: { extension: "avif", label: "AVIF", mimeType: "image/avif" },
  gif: { extension: "gif", label: "GIF", mimeType: "image/gif" },
  jpeg: { extension: "jpg", label: "JPEG", mimeType: "image/jpeg" },
  png: { extension: "png", label: "PNG", mimeType: "image/png" },
  tiff: { extension: "tiff", label: "TIFF", mimeType: "image/tiff" },
  webp: { extension: "webp", label: "WebP", mimeType: "image/webp" },
} as const;

type SupportedImageFormat = keyof typeof supportedImageFormats;

const supportedImageFormatList = new Intl.ListFormat("en", {
  type: "disjunction",
}).format(Object.values(supportedImageFormats).map(({ label }) => label));
const maxImageSizeLabel = `${MAX_IMAGE_BYTES / (1024 * 1024)} MB`;

export type DecodedImage = {
  buffer: Buffer;
  extension: string;
  mimeType: string;
};

export async function decodeImageData(input: string): Promise<DecodedImage> {
  const value = input.trim();
  if (value.length > MAX_BASE64_CHARS + 256) {
    throw new Error(`Image exceeds the ${maxImageSizeLabel} limit`);
  }

  const base64 = stripDataUrlPrefix(value).replace(/\s+/g, "");

  if (!base64) {
    throw new Error("Image data is empty");
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw new Error("Image data must be valid base64");
  }

  const remainder = base64.length % 4;
  if (remainder === 1 || (base64.includes("=") && remainder !== 0)) {
    throw new Error("Image data must be valid base64");
  }

  const normalized = base64.padEnd(base64.length + ((4 - remainder) % 4), "=");

  const paddingBytes = normalized.endsWith("==")
    ? 2
    : normalized.endsWith("=")
      ? 1
      : 0;
  const estimatedBytes = (normalized.length / 4) * 3 - paddingBytes;
  if (estimatedBytes > MAX_IMAGE_BYTES) {
    throw new Error(`Image exceeds the ${maxImageSizeLabel} limit`);
  }

  const buffer = Buffer.from(normalized, "base64");
  if (buffer.length === 0) {
    throw new Error("Image data is empty");
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error(`Image exceeds the ${maxImageSizeLabel} limit`);
  }

  let format: string | undefined;
  try {
    format = (await sharp(buffer).metadata()).format;
  } catch {
    throw new Error("Image data could not be decoded as an image");
  }

  if (!format || !(format in supportedImageFormats)) {
    throw new Error(
      `Unsupported image format. Supported formats: ${supportedImageFormatList}`,
    );
  }

  const { extension, mimeType } =
    supportedImageFormats[format as SupportedImageFormat];

  return { buffer, extension, mimeType };
}

function stripDataUrlPrefix(value: string): string {
  if (!value.startsWith("data:")) return value;

  const match = /^data:image\/[^;,]+(?:;[^,]*)*;base64,/i.exec(value);
  if (!match) {
    throw new Error(
      "Image data URL must be in the format data:image/<type>;base64,<data>",
    );
  }

  return value.slice(match[0].length);
}

type UploadMediaToolOptions = {
  collection: MediaCollectionSlug;
  description: string;
  name: string;
};

export function createUploadMediaTool({
  collection,
  description,
  name,
}: UploadMediaToolOptions): MCPTool {
  return {
    description,
    handler: async (args, req) => {
      try {
        const { alt, data } = args;
        if (typeof data !== "string") {
          throw new Error("`data` must be a base64-encoded image string");
        }
        if (alt !== undefined && typeof alt !== "string") {
          throw new Error("`alt` must be a string");
        }

        const image = await decodeImageData(data);

        const doc = await req.payload.create({
          collection,
          data: alt === undefined ? {} : { alt },
          depth: 0,
          file: {
            data: image.buffer,
            mimetype: image.mimeType,
            name: `upload.${image.extension}`,
            size: image.buffer.length,
          },
          overrideAccess: false,
          req,
          ...(req.user ? { user: req.user } : {}),
        });

        const {
          id,
          filename,
          url,
          alt: savedAlt,
          mimeType,
          filesize,
          width,
          height,
        } = doc;
        const mediaInfo = {
          id,
          filename,
          url,
          alt: savedAlt,
          mimeType,
          filesize,
          width,
          height,
        };
        const response = {
          content: [
            {
              type: "text" as const,
              text: `Image uploaded to "${collection}".\n\`\`\`json\n${JSON.stringify(mediaInfo)}\n\`\`\``,
            },
          ],
        };

        return response;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        req.payload.logger.error(
          `[payload-mcp] Error uploading image to ${collection}: ${errorMessage}`,
        );
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Error uploading image to "${collection}": ${errorMessage}`,
            },
          ],
        };
      }
    },
    name,
    parameters: {
      alt: z
        .string()
        .optional()
        .describe("Optional alt text describing the image for accessibility."),
      data: z
        .string()
        .describe(
          `Base64-encoded image bytes or a data URL (data:image/png;base64,...). Supported formats: ${supportedImageFormatList}. Max ${maxImageSizeLabel}.`,
        ),
    },
  };
}
