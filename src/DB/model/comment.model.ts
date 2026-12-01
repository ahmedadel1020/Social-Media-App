import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface";

import { reactionschema } from "./post.model";

const commentschema = new mongoose.Schema<IComment>(
  {
    commentId: { type: mongoose.Types.ObjectId, ref: "comment" },
    postId: { type: mongoose.Types.ObjectId, ref: "post", required: true },
    assetId: { type: String },
    createdBy: { type: mongoose.Types.ObjectId, ref: "user", required: true },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "user" }],

    attachments: [String],
    content: {
      type: String,
      min: 5,
      max: 5000,
      required: function (this) {
        return !this.attachments?.length;
      },
    },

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
export const CommentModel =
  mongoose.models.Comment || mongoose.model<IComment>("comment", commentschema);

export type HComment = HydratedDocument<IComment>;
