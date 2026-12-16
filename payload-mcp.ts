import type { MCPPluginConfig } from "@payloadcms/plugin-mcp";
import type { CollectionConfig } from "payload";
// mcp plugin requires zod v3, not v4
// https://github.com/payloadcms/payload/discussions/14318#discussioncomment-14806099
import z from "zod-v3";
import { isAdmin, isEditor } from "@/cms/access/roles";
import { feedbackClassificationValueList } from "@/lib/constants/feedback-classification";
import { reactionOptionsDescription } from "@/lib/constants/reactions";
import { APP_NAME } from "@/lib/constants/site";
import { getLessonContentSyntaxGuide } from "@/lib/mcp/lesson-content-syntax-guide";
import { redactField, redactResponse } from "@/lib/mcp/redact-response";
import { createUploadMediaTool } from "@/lib/mcp/upload-media";

// https://github.com/payloadcms/payload/issues/17125

/**
 * @see https://payloadcms.com/docs/plugins/mcp
 */
const PayloadMCPConfig: MCPPluginConfig = {
  userCollection: "users",
  mcp: {
    serverOptions: {
      instructions:
        "This is a Payload CMS MCP server for managing math-course content. " +
        "Prefer read operations first, make the smallest necessary content changes. " +
        "Use `select` parameter to request only the fields needed for the task. " +
        "Prefer the lowest `depth` that completes the task. " +
        "Use `uploadMediaPublic`, `uploadMediaPrivate`, or `uploadPoster` to upload images, " +
        "and the media collections' find tools to inspect image metadata. " +
        "You are not allowed to publish or delete content.",
      serverInfo: {
        name: `${APP_NAME} CMS`,
        version: "0.1.0",
      },
    },
    tools: [
      {
        name: "getLessonSyntaxGuide",
        description:
          "Returns the Markdown/LaTeX/Mermaid/Desmos/callout syntax rules for lesson content. Call before creating or editing lessons.",
        parameters: z.object({}).shape,
        handler: async () => ({
          content: [{ type: "text", text: getLessonContentSyntaxGuide() }],
        }),
      },
      createUploadMediaTool({
        name: "uploadMediaPublic",
        collection: "media-public",
        description:
          "Upload an image to the public media collection (publicly readable, served from the public CDN). " +
          "Provide the image as base64 or a data URL. Returns the created media document info. " +
          "Use for images embedded in published lessons.",
      }),
      createUploadMediaTool({
        name: "uploadMediaPrivate",
        collection: "media-private",
        description:
          "Upload an image to the private media collection (readable only by learners enrolled in courses whose lessons reference it). " +
          "Provide the image as base64 or a data URL. Returns the created media document info. " +
          "Use for images embedded in paid lessons.",
      }),
      createUploadMediaTool({
        name: "uploadPoster",
        collection: "posters",
        description:
          "Upload a course poster image. The dominant color palette and blurhash are generated automatically. " +
          "Provide the image as base64 or a data URL. Returns the created poster document info.",
      }),
    ],
  },

  collections: {
    lessons: {
      enabled: { find: true, create: true, update: true, delete: false },
      description:
        "Individual lessons within a math course. Each belongs to a course and optional chapter, has a type (text/quiz/video), markdown content, quiz questions, or a linked Mux video with chapters. " +
        "Use to draft, edit, or review lesson content. " +
        "Before creating or updating any lesson content (content, videoDescription, quiz fields), call `getLessonSyntaxGuide` first.",
      overrideResponse: (response) =>
        redactResponse(response, [
          redactField("videoBlurDataURL", "[omitted]"),
          redactField("blurhash", "[omitted]"),
          redactField("playbackOptions", "[omitted]"),
        ]),
    },
    chapters: {
      enabled: { find: true, create: true, update: true, delete: false },
      description:
        "Chapters group lessons within a course. " +
        "Has a title and a course relation. " +
        "Use to list, create, rename, or reorganize chapters.",
      overrideResponse: (response) =>
        redactResponse(response, [redactField("blurhash", "[omitted]")]),
    },
    courses: {
      enabled: { find: true, create: true, update: true, delete: false },
      description:
        "Top-level math courses with pricing, description, and computed stats (lessonCount, totalVideoSeconds, etc). " +
        "Use to look up course metadata or update description/title. " +
        "You are not allowed to change the price.",
      overrideResponse: (response) =>
        redactResponse(response, [redactField("blurhash", "[omitted]")]),
    },
    "media-public": {
      enabled: { find: true, create: false, update: true, delete: false },
      description:
        "Public media collection for image files served from the public CDN. " +
        "Use findMediaPublic to get image metadata (id, filename, url, alt, dimensions, sizes). " +
        "Files can only be added with the `uploadMediaPublic` tool. " +
        "Update is for metadata such as alt text; do not change generated fields.",
      overrideResponse: (response) =>
        redactResponse(response, [redactField("blurhash", "[omitted]")]),
    },
    "media-private": {
      enabled: { find: true, create: false, update: true, delete: false },
      description:
        "Private media collection for image files that are only accessible to learners enrolled in courses whose lessons reference them. " +
        "Use findMediaPrivate to get image metadata (id, filename, url, alt, dimensions, sizes). " +
        "Files can only be added with the `uploadMediaPrivate` tool. " +
        "Update is for metadata such as alt text; do not change generated fields.",
      overrideResponse: (response) =>
        redactResponse(response, [redactField("blurhash", "[omitted]")]),
    },
    posters: {
      enabled: { find: true, create: false, update: true, delete: false },
      description:
        "Course poster image collection. Each poster has auto-generated palette and blurhash metadata. " +
        "Use findPosters to get poster metadata (id, filename, url, alt, palette, dimensions). " +
        "Files can only be added with the `uploadPoster` tool. " +
        "Update is for metadata such as alt text; do not change generated fields.",
      overrideResponse: (response) =>
        redactResponse(response, [redactField("blurhash", "[omitted]")]),
    },
    feedback: {
      enabled: { find: true, create: false, update: false, delete: false },
      description:
        "Learner feedback for lessons. Read-only and intended for answering questions about feedback. " +
        `Reactions are ${reactionOptionsDescription}. Automated classification fields: ` +
        `classificationStatus (one of ${feedbackClassificationValueList.status}), ` +
        `category (one of ${feedbackClassificationValueList.category}), ` +
        `importance (one of ${feedbackClassificationValueList.importance}), sentiment (one of ` +
        `${feedbackClassificationValueList.sentiment}), spam, spamProbability, actionableProbability, ` +
        "and comment. Use `where` to filter, for example " +
        '{"lesson":{"equals":"<lessonId>"},"category":{"equals":"bug"},"spam":{"equals":false}}. ' +
        "To find feedback for a lesson by title or course, first find the lesson with `findLessons` " +
        "and use its id in the `lesson` filter. " +
        'Use depth: 0 so lesson comes back as a bare id, and sort: "-createdAt" for newest feedback; ' +
        'to get lesson titles, call `findLessons` with those ids and select: {"title":true}. ' +
        "User names and emails are redacted from responses.",
      overrideResponse: (response) =>
        redactResponse(response, [
          redactField("userEmail"),
          redactField("userName"),
          redactField("blurhash", "[omitted]"),
          redactField("videoBlurDataURL", "[omitted]"),
          redactField("playbackOptions", "[omitted]"),
        ]),
    },
  },

  overrideApiKeyCollection: (
    collection: CollectionConfig,
  ): CollectionConfig => ({
    ...collection,
    auth: {
      ...(typeof collection.auth === "object" ? collection.auth : {}),
      useAPIKey: { reveal: true },
    },
    access: {
      read: ({ req }) => {
        const user = req.user;
        if (isAdmin(user)) return true;
        if (isEditor(user)) {
          return {
            user: {
              equals: user?.id,
            },
          };
        }
        return false;
      },
      create: ({ req }) => isAdmin(req.user),
      update: ({ req }) => {
        const user = req.user;
        if (isAdmin(user)) return true;
        const isRevealRequest =
          req.method === "POST" &&
          req.pathname?.replace(/\/+$/, "").endsWith("/api-key/reveal");
        if (isEditor(user) && isRevealRequest) {
          return {
            user: {
              equals: user?.id,
            },
          };
        }
        return false;
      },
      delete: ({ req }) => isAdmin(req.user),
      unlock: ({ req }) => isAdmin(req.user),
    },
    // let admins issue API keys on behalf of other users (editors)
    fields: collection.fields.map((field) => {
      if (field.type === "relationship" && field.name === "user") {
        return {
          ...field,
          access: {
            create: ({ req }) => isAdmin(req.user),
            update: ({ req }) => isAdmin(req.user),
          },
        };
      }
      return field;
    }),
  }),
};

export default PayloadMCPConfig;
