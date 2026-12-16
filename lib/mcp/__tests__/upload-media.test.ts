import type { PayloadRequest } from "payload";
import { describe, expect, it, vi } from "vitest";
import { createUploadMediaTool, decodeImageData } from "@/lib/mcp/upload-media";

// 1x1 transparent PNG
const pixelPngBase64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

const createTool = () =>
  createUploadMediaTool({
    name: "uploadMediaPublic",
    collection: "media-public",
    description: "Upload a public image",
  });

const createMockRequest = (create: ReturnType<typeof vi.fn>) =>
  ({
    payload: {
      create,
      logger: { error: vi.fn() },
    },
    user: { id: "user-1", role: "editor" },
  }) as unknown as PayloadRequest;

describe("decodeImageData", () => {
  it("decodes raw base64 and detects the format", async () => {
    const image = await decodeImageData(pixelPngBase64);

    expect(image.mimeType).toBe("image/png");
    expect(image.extension).toBe("png");
    expect(image.buffer.length).toBeGreaterThan(0);
  });

  it("decodes data URLs and ignores whitespace", async () => {
    const image = await decodeImageData(
      `data:image/png;base64,${pixelPngBase64.slice(0, 10)}\n${pixelPngBase64.slice(10)}`,
    );

    expect(image.mimeType).toBe("image/png");
  });

  it("accepts an image exactly at the decoded size limit", async () => {
    const png = Buffer.from(pixelPngBase64, "base64");
    const exactLimit = Buffer.concat([
      png,
      Buffer.alloc(10 * 1024 * 1024 - png.length),
    ]);

    const image = await decodeImageData(exactLimit.toString("base64"));

    expect(image.buffer).toHaveLength(10 * 1024 * 1024);
  });

  it("rejects invalid base64", async () => {
    await expect(decodeImageData("not base64!!")).rejects.toThrow(
      "valid base64",
    );
  });

  it("rejects non-image data", async () => {
    const textBase64 = Buffer.from("hello").toString("base64");

    await expect(decodeImageData(textBase64)).rejects.toThrow(
      "decoded as an image",
    );
  });

  it("rejects non-image data URLs", async () => {
    await expect(
      decodeImageData("data:text/plain;base64,aGVsbG8="),
    ).rejects.toThrow("data:image");
  });
});

describe("createUploadMediaTool", () => {
  it("creates the media document with access control and returns only safe metadata", async () => {
    const create = vi.fn().mockResolvedValue({
      id: "media-1",
      filename: "diagram.png",
      url: "https://cdn.example.com/diagram.png",
      alt: "Diagram",
      blurhash: "secret-blurhash",
    });
    const req = createMockRequest(create);
    const tool = createTool();

    const result = await tool.handler(
      { data: `data:image/png;base64,${pixelPngBase64}`, alt: "Diagram" },
      req,
      {},
    );

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "media-public",
        data: { alt: "Diagram" },
        overrideAccess: false,
        req,
        user: req.user,
      }),
    );
    expect(create.mock.calls[0][0].file).toMatchObject({
      mimetype: "image/png",
      name: "upload.png",
    });
    const text = result.content[0].text;
    expect(text).toContain('"id":"media-1"');
    expect(text).not.toContain("secret-blurhash");
    expect(text).toContain('"filename":"diagram.png"');
    expect(text).not.toContain("blurhash");
  });

  it("returns an error and does not create a document for invalid data", async () => {
    const create = vi.fn();
    const req = createMockRequest(create);
    const tool = createTool();

    const result = await tool.handler({ data: "not base64!!" }, req, {});

    expect(create).not.toHaveBeenCalled();
    expect(result.content[0].text).toContain("Error uploading image");
    expect("isError" in result && result.isError).toBe(true);
  });
});
