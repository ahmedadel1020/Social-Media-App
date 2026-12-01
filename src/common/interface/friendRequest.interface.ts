import mongoose from "mongoose";
import { Iuser } from "./user.interface";
import { FriendRequestEnum } from "../enum/user.enum";

export interface IFriendRequest {
  createdAt?: Date;
  updatedAt?: Date;
  senderId: mongoose.Types.ObjectId | Iuser;
  receiverId: mongoose.Types.ObjectId | Iuser;
  note?: string;
  status: FriendRequestEnum;
}
