import { LogoutEnum } from "../../common/enum/security.enum";
import { FriendRequestEnum } from "../../common/enum/user.enum";
import {
  ConflictRequestException,
  NotFoundRequestException,
} from "../../common/exception/domain.exception";
import { IFriendRequest } from "../../common/interface/friendRequest.interface";
import { Iuser } from "../../common/interface/user.interface";
import {
  friendRequestRepository,
  FriendRequestRepository,
} from "../../common/repository/friendRequest.repositroy";
import userRepositroy, {
  UserRepository,
} from "../../common/repository/user.repositroy";
import cacheService, {
  CahcheService,
} from "../../common/service/cache.service";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import {
  JwtpayloadType,
  tokenService,
  TokenService,
} from "../../common/service/token.service";
import { IFile } from "../../common/types/multer.types";
import { ACCESS_TOKEN_EXPIERS_IN } from "../../config";
import { HUser } from "../../DB/model/user.model";
import { AcceptFriendRequestDto, SendFriendRequestDto } from "./dto/user.dto";

export class UserService {
  private tokenservice: TokenService;
  private cacheservicve: CahcheService;
  private readonly cloudService: CloudService;
  private readonly friendRequestRepository: FriendRequestRepository;
  private readonly userRepository: UserRepository;

  constructor() {
    this.tokenservice = tokenService;
    this.cacheservicve = cacheService;
    this.cloudService = cloudService;
    this.userRepository = userRepositroy;
    this.friendRequestRepository = friendRequestRepository;
  }

  async rotateToken(payload: JwtpayloadType, user: HUser, issuer: string) {
    const accessExpiresIn = (payload.iat + ACCESS_TOKEN_EXPIERS_IN) * 1000;
    const currenttime = 30 * 60000 + Date.now();
    if (currenttime < accessExpiresIn) {
      throw new ConflictRequestException();
    }
    const data = await this.tokenservice.createLoginCredintials({
      user,
      issuer,
    });
    await this.tokenservice.createRevokeToken({ payload });
    return data;
  }
  async profileImage(file: IFile, user: HUser): Promise<Iuser> {
    const oldImage = user.image;
    user.image = await this.cloudService.uploadAsset({
      file,
      path: `user/${user._id.toString()}/profile`,
    });
    await user.save();
    if (oldImage?.length) {
      await this.cloudService.deleteAsset({ Key: oldImage });
    }
    return user.toJSON();
  }

  async profileCoverImages(files: IFile[], user: HUser): Promise<Iuser> {
    const oldCover = user.coverImage || [];
    user.coverImage = await this.cloudService.uploadAssets({
      files,
      path: `user/${user._id.toString()}/profile/cover`,
    });
    await user.save();
    if (oldCover?.length) {
      await this.cloudService.deleteAssets({ Keys: oldCover });
    }
    return user.toJSON();
  }

  async logout(
    payload: JwtpayloadType,
    user: HUser,
    { action = LogoutEnum.DEVICE }: { action: LogoutEnum },
  ) {
    switch (action) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date();
        await user.save();
        await this.cacheservicve.del({
          key: await this.cacheservicve.keys({
            prefix: this.tokenservice.userBaseRevokeTokenKey({
              userid: payload.sub,
            }),
          }),
        });
        break;

      default:
        await this.tokenservice.createRevokeToken({ payload });
        break;
    }
    return;
  }

  async sendFriendRequest(
    { receiverId, note }: SendFriendRequestDto,
    user: HUser,
  ): Promise<IFriendRequest> {
    if (receiverId.toString() == user._id.toString()) {
      throw new ConflictRequestException("can't send request to your self");
    }
    const checkReceiver = await this.userRepository.findOne({
      filter: {
        _id: receiverId,
      },
    });
    if (!checkReceiver) {
      throw new NotFoundRequestException("recevier id not found");
    }
    const checkRequestDuplicate = await this.friendRequestRepository.findOne({
      filter: {
        senderId: { $in: [user._id, receiverId] },
        recevierId: { $in: [user._id, receiverId] },
      },
    });
    if (checkRequestDuplicate) {
      throw new ConflictRequestException("request already exist");
    }
    const request = await this.friendRequestRepository.create({
      data: { note, receiverId, senderId: user._id },
    });
    return request.toJSON();
  }

  async acceptFriendRequest(
    { friendRequestId }: AcceptFriendRequestDto,
    user: HUser,
  ) {
    const request = await this.friendRequestRepository.findOneAndUpdate({
      filter: {
        _id: friendRequestId,
        receiverId: user._id,
        status: FriendRequestEnum.PENDING,
      },
      update: {
        status: FriendRequestEnum.ACCEPTED,
      },
    });
    if (!request) {
      throw new NotFoundRequestException("invalid request");
    }
    await Promise.all([
      this.userRepository.updateOne({
        filter: { _id: request.senderId },
        update: {
          $addToSet: { friends: request.receiverId },
        },
      }),
      this.userRepository.updateOne({
        filter: { _id: request.receiverId },
        update: {
          $addToSet: { friends: request.senderId },
        },
      }),
    ]);
    return request.toJSON();
  }

  async cancelFriendRequest(
    { friendRequestId }: AcceptFriendRequestDto,
    user: HUser,
  ) {
    const request = await this.friendRequestRepository.findOneAndDelete({
      filter: {
        _id: friendRequestId,
        status: FriendRequestEnum.PENDING,
        $or: [{ senderId: user._id }, { receiverId: user._id }],
      },
    });
    if (!request) {
      throw new NotFoundRequestException("invalid request");
    }

    return request;
  }
}

export const userService = new UserService();
