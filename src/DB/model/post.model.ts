import mongoose, { HydratedDocument } from "mongoose";
import { IPost, IReaction } from "../../common/interface/post.interface";
import { PrivacyEnum, ReactionEnum } from "../../common/enum/post.enum";

export const reactionschema = new mongoose.Schema<IReaction>(
  {
    createdBy: { type: mongoose.Types.ObjectId, ref: "user", required: true },
    reaction: { type: Number, enum: ReactionEnum, default: ReactionEnum.LIKE },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);

const postschema = new mongoose.Schema<IPost>(
  {
    folderId: { type: Number, required: true },
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: "user" }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: "user" }],
    allowShare: Boolean,
    attachments: [String],
    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    createdBy: { type: mongoose.Types.ObjectId, ref: "user", required: true },
    privacy: { type: Number, enum: PrivacyEnum, default: PrivacyEnum.PUBLIC },
    reactions: [reactionschema],
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);
export const postModel =
  mongoose.models.post || mongoose.model<IPost>("post", postschema);

export type Hpost = HydratedDocument<IPost>;
