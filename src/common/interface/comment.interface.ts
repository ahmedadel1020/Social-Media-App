import mongoose from "mongoose";
import { Iuser } from "./user.interface";

import { IPost, IReaction } from "./post.interface";

export interface IComment {
  assetId: string;
  createdBy: mongoose.Types.ObjectId | Iuser;
  postId: mongoose.Types.ObjectId | IPost;
  commentId?: mongoose.Types.ObjectId | IComment;
  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | Iuser[];
  reactions: IReaction[];
  createdAt?: Date;
  updatedAt?: Date;
}
