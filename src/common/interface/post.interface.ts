import mongoose from "mongoose";
import { Iuser } from "./user.interface";
import { PrivacyEnum, ReactionEnum } from "../enum";

export interface IReaction {
  createdAt: Date;
  updatedAt: Date;
  createdBy: mongoose.Types.ObjectId | Iuser;
  reaction: ReactionEnum;
}

export interface IPost {
  folderId: number;
  createdBy: mongoose.Types.ObjectId | Iuser;
  content: string;
  attachments: string[];
  mentions?: mongoose.Types.ObjectId[] | Iuser[];
  sharedBy: mongoose.Types.ObjectId[] | Iuser[];
  allowShare: boolean;
  reactions: IReaction[];
  privacy: PrivacyEnum;
  createdAt?: Date;
  updatedAt?: Date;
}
