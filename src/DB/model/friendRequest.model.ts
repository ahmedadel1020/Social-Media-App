import mongoose, { HydratedDocument } from "mongoose";
import { IFriendRequest } from "../../common/interface";
import { string } from "zod";
import { FriendRequestEnum } from "../../common/enum/user.enum";

const friendRequestschema = new mongoose.Schema<IFriendRequest>(
  {
    note: { type: String, minLength: 5, maxlength: 5000 },
    receiverId: { type: mongoose.Types.ObjectId, ref: "user", required: true },
    senderId: { type: mongoose.Types.ObjectId, ref: "user", required: true },
    status: {
      type: Number,
      default: FriendRequestEnum.PENDING,
      enum: FriendRequestEnum,
    },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);
export const FriendRequestModel =
  mongoose.models.friendRequest ||
  mongoose.model<IFriendRequest>("friendRequest", friendRequestschema);

export type HfriendRequest = HydratedDocument<IFriendRequest>;
