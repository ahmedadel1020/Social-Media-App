import { z } from "zod";
import { generalValidationFields } from "../../common/utils/validation";
import { LanguageEnum } from "../../common/enum/security.enum";
import { PrivacyEnum, ReactionEnum } from "../../common/enum/post.enum";
export const createComment = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        mentions: z
          .array(generalValidationFields.id(lang))
          .min(1)
          .max(5)
          .optional(),
        allowShare: z
          .stringbool({ truthy: ["true"], falsy: ["false"] })
          .default(true),
        content: z.string().min(5).max(50000).optional(),
        privacy: z.coerce
          .number()
          .pipe(
            z.union([
              z.literal(PrivacyEnum.FRIENDS),
              z.literal(PrivacyEnum.ONLY_ME),
              z.literal(PrivacyEnum.PUBLIC),
            ]),
          )
          .default(PrivacyEnum.PUBLIC),
      }),
      files: z.array(generalValidationFields.file(lang).optional()).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body?.content?.length && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "content is required",
        });
      }
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }

      //   if (!Object.values(PrivacyEnum).includes(data.body.privacy)) {
      //   ctx.addIssue({
      //     code: "custom",
      //     path: ["privacy"],
      //     message: "invalid privacy value",
      //   });
      // }
    });
};

export const updateComment = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        removeAttachments: z.array(z.string()).min(1).optional(),
        mentions: z
          .array(generalValidationFields.id(lang))
          .min(1)
          .max(5)
          .optional(),
        removeMentions: z
          .array(generalValidationFields.id(lang))
          .min(1)
          .optional(),
        allowShare: z
          .stringbool({ truthy: ["true"], falsy: ["false"] })
          .optional(),
        content: z.string().min(5).max(50000).optional(),
        privacy: z.coerce
          .number()
          .pipe(
            z.union([
              z.literal(PrivacyEnum.FRIENDS),
              z.literal(PrivacyEnum.ONLY_ME),
              z.literal(PrivacyEnum.PUBLIC),
            ]),
          )
          .optional(),
      }),
      files: z.array(generalValidationFields.file(lang).optional()).optional(),
      params: z.strictObject({
        commentId: generalValidationFields.id(lang),
      }),
    })
    .superRefine((data, ctx) => {
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }

      if (data.body.removeMentions?.length) {
        data.body.removeMentions = [...new Set(data.body.removeMentions)];
      }

      if (data.body.removeAttachments?.length) {
        data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
      }
    });
};

export const list = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      page: z.coerce.number().min(1),
      limit: z.coerce.number().min(1),
      search: z.string().optional(),
    }),
  });
};

export const react = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      reaction: z.enum(ReactionEnum).default(ReactionEnum.LIKE),
    }),
  });
};
