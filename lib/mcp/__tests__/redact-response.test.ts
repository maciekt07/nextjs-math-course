import { describe, expect, it } from "vitest";
import { redactField, redactResponse } from "@/lib/mcp/redact-response";
import type { Feedback, MuxVideo } from "@/types/payload-types";

const feedback = {
  id: "feedback-1",
  userName: 'Carl "CJ" Johnson',
  userId: "user-1",
  userEmail: "carl@example.com",
  reaction: 3,
  comment: "Great lesson",
} satisfies Pick<
  Feedback,
  "id" | "userName" | "userId" | "userEmail" | "reaction" | "comment"
>;

const video = {
  id: "video-1",
  title: "Introduction",
  playbackOptions: [
    {
      playbackId: "playback-1",
      playbackPolicy: "signed",
      playbackUrl: "https://stream.mux.com/playback-1.m3u8",
      posterUrl: "https://image.mux.com/playback-1/thumbnail.webp",
      gifUrl: "https://image.mux.com/playback-1/animated.gif",
      id: "option-1",
    },
  ],
} satisfies Pick<MuxVideo, "id" | "title" | "playbackOptions">;

const toResponse = (text: string) => ({
  content: [{ text, type: "text" }],
});

const fence = (value: unknown) => "```json\n" + JSON.stringify(value) + "\n```";

function redactText(
  text: string,
  ...redactions: ReturnType<typeof redactField>[]
) {
  const response = toResponse(`\`\`\`json\n${text}\n\`\`\``);
  const result = redactResponse(response, redactions).content[0].text;
  return result.slice("```json\n".length, -"\n```".length);
}

describe("redactField with string values", () => {
  it("redacts a string field in compact JSON", () => {
    const result = redactText(
      JSON.stringify(feedback),
      redactField("userEmail"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userEmail).toBe("[redacted]");
    expect(result).not.toContain(feedback.userEmail);
  });

  it("redacts string values containing escaped quotes", () => {
    const result = redactText(
      JSON.stringify(feedback),
      redactField("userName"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userName).toBe("[redacted]");
    expect(parsed.userEmail).toBe(feedback.userEmail);
  });

  it("redacts every occurrence of the field", () => {
    const result = redactText(
      JSON.stringify([feedback, feedback]),
      redactField("userEmail"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>[];

    expect(parsed).toHaveLength(2);
    expect(parsed.every((item) => item.userEmail === "[redacted]")).toBe(true);
  });

  it("supports a custom replacement", () => {
    const result = redactText(
      JSON.stringify(feedback),
      redactField("userName", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userName).toBe("[omitted]");
  });

  it("treats dollar signs in the replacement literally", () => {
    const result = redactText(
      JSON.stringify(feedback),
      redactField("userEmail", "$&"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userEmail).toBe("$&");
    expect(result).not.toContain(feedback.userEmail);
  });

  it("treats field names literally", () => {
    const result = redactText(
      JSON.stringify({ "a.b": "secret", aXb: "keep" }),
      redactField("a.b"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed["a.b"]).toBe("[redacted]");
    expect(parsed.aXb).toBe("keep");
  });

  it("ignores field names inside escaped string values", () => {
    const comment = 'Follow-up: "userEmail": "leaked@example.com"';
    const result = redactText(
      JSON.stringify({ ...feedback, comment }),
      redactField("userEmail"),
      redactField("userName"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.comment).toBe(comment);
    expect(parsed.userEmail).toBe("[redacted]");
    expect(parsed.userName).toBe("[redacted]");
  });

  it("redacts pretty-printed JSON", () => {
    const result = redactText(
      JSON.stringify(feedback, null, 2),
      redactField("userName"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userName).toBe("[redacted]");
    expect(parsed.userId).toBe(feedback.userId);
  });

  it("redacts JSON inside MCP code fences", () => {
    const text = `Collection: "feedback"\nTotal: 1 documents\n\n${fence(feedback)}`;
    const result = redactResponse(toResponse(text), [redactField("userEmail")])
      .content[0].text;

    expect(result).toContain('Collection: "feedback"');
    expect(result).not.toContain(feedback.userEmail);
  });

  it("handles code fences inside JSON string values", () => {
    const content = "```mermaid\nflowchart LR\n```";
    const text = fence({ ...video, content });
    const result = redactResponse(toResponse(text), [
      redactField("playbackOptions", "[omitted]"),
    ]).content[0].text;

    const parsed = JSON.parse(
      result.slice("```json\n".length, -"\n```".length),
    ) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
    expect(parsed.content).toBe(content);
  });

  it("redacts matching fields regardless of value type", () => {
    const text = JSON.stringify({
      userEmail: null,
      userName: ["Jane", "Doe"],
      userId: { id: "user-1" },
    });
    const result = redactText(
      text,
      redactField("userEmail", "[hidden]"),
      redactField("userName", "[hidden]"),
      redactField("userId", "[hidden]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.userEmail).toBe("[hidden]");
    expect(parsed.userName).toBe("[hidden]");
    expect(parsed.userId).toBe("[hidden]");
  });
});

describe("redactField with array values", () => {
  it("redacts an array of objects", () => {
    const result = redactText(
      JSON.stringify(video),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
    expect(parsed.id).toBe(video.id);
    expect(parsed.title).toBe(video.title);
  });

  it("redacts nested arrays", () => {
    const result = redactText(
      JSON.stringify({ playbackOptions: [[1, 2], [3]], id: "x" }),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
    expect(parsed.id).toBe("x");
  });

  it("redacts arrays containing closing brackets in strings", () => {
    const result = redactText(
      JSON.stringify({
        playbackOptions: [{ playbackUrl: "a],b" }],
        id: "x",
      }),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
    expect(parsed.id).toBe("x");
  });

  it("redacts pretty-printed arrays", () => {
    const result = redactText(
      JSON.stringify(video, null, 2),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
    expect(parsed.title).toBe(video.title);
  });

  it("redacts empty arrays", () => {
    const result = redactText(
      JSON.stringify({
        ...video,
        playbackOptions: [],
      }),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[omitted]");
  });

  it("redacts every occurrence of the field", () => {
    const result = redactText(
      JSON.stringify([video, video]),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>[];

    expect(parsed).toHaveLength(2);
    expect(parsed.every((item) => item.playbackOptions === "[omitted]")).toBe(
      true,
    );
  });

  it("supports a custom replacement", () => {
    const result = redactText(
      JSON.stringify(video),
      redactField("playbackOptions", "[custom]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("[custom]");
  });

  it("treats dollar signs in the replacement literally", () => {
    const result = redactText(
      JSON.stringify(video),
      redactField("playbackOptions", "$&"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.playbackOptions).toBe("$&");
  });

  it("treats field names literally", () => {
    const result = redactText(
      JSON.stringify({ "a.b": [1, 2], aXb: [3] }),
      redactField("a.b"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed["a.b"]).toBe("[redacted]");
    expect(parsed.aXb).toEqual([3]);
  });

  it("ignores field names inside escaped string values", () => {
    const comment = 'Follow-up: "playbackOptions": [1, 2]';
    const result = redactText(
      JSON.stringify({ ...video, comment }),
      redactField("playbackOptions", "[omitted]"),
    );

    const parsed = JSON.parse(result) as Record<string, unknown>;

    expect(parsed.comment).toBe(comment);
    expect(parsed.playbackOptions).toBe("[omitted]");
  });
});

describe("redactResponse", () => {
  it("applies multiple redactions to every content item", () => {
    const secondFeedback = {
      ...feedback,
      id: "feedback-2",
      userName: "John Doe",
      userEmail: "john@example.com",
    };
    const response = {
      content: [
        { text: fence(feedback), type: "text" },
        { text: fence(secondFeedback), type: "text" },
      ],
    };

    const result = redactResponse(response, [
      redactField("userEmail"),
      redactField("userName"),
    ]);

    for (const item of result.content) {
      const parsed = JSON.parse(
        item.text.slice("```json\n".length, -"\n```".length),
      ) as Record<string, unknown>;

      expect(parsed.userEmail).toBe("[redacted]");
      expect(parsed.userName).toBe("[redacted]");
    }
  });

  it("redacts unfenced JSON returned by find-by-id", () => {
    const text = `Resource from collection "feedback":\n${JSON.stringify(feedback)}`;
    const result = redactResponse(toResponse(text), [
      redactField("userEmail"),
      redactField("userName"),
    ]).content[0].text;

    const json = result.slice(result.indexOf("{"));
    const parsed = JSON.parse(json) as Record<string, unknown>;

    expect(result).toContain('Resource from collection "feedback":');
    expect(result).not.toContain(feedback.userEmail);
    expect(result).not.toContain(feedback.userName);
    expect(parsed.userEmail).toBe("[redacted]");
    expect(parsed.userName).toBe("[redacted]");
  });

  it("preserves non-matching text", () => {
    const text = 'Collection: "feedback"\nTotal: 0 documents';
    const response = toResponse(text);

    expect(redactResponse(response, [redactField("userEmail")])).toEqual(
      response,
    );
  });

  it("handles empty content", () => {
    expect(redactResponse({ content: [] }, [redactField("userEmail")])).toEqual(
      { content: [] },
    );
  });

  it("skips content items without text", () => {
    const image = { type: "image", data: "base64-data" };
    const response = {
      content: [{ text: fence(feedback), type: "text" }, image],
    };

    const result = redactResponse(response, [redactField("userEmail")]);

    expect(result.content[1]).toEqual(image);
  });

  it("does not mutate the input response", () => {
    const text = fence(feedback);
    const response = toResponse(text);

    const result = redactResponse(response, [redactField("userEmail")]);

    expect(result).not.toBe(response);
    expect(result.content).not.toBe(response.content);
    expect(result.content[0]).not.toBe(response.content[0]);
    expect(result.content[0].text).not.toBe(text);
    expect(response.content[0].text).toBe(text);
  });
});
