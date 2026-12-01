import { FriendRequestModel } from "../../DB/model/friendRequest.model";
import { IFriendRequest } from "../interface/friendRequest.interface";
import { DatabaseRepository } from "./base.repositroy";

export class FriendRequestRepository extends DatabaseRepository<IFriendRequest> {
  constructor() {
    super(FriendRequestModel);
  }
}

export const friendRequestRepository = new FriendRequestRepository();
