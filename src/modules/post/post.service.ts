import { file, input } from "zod";
import {
  BadRequestException,
  NotFoundRequestException,
} from "../../common/exception/domain.exception";
import {
  friendRequestRepository,
  FriendRequestRepository,
} from "../../common/repository/friendRequest.repositroy";
import {
  postrepository,
  PostRepository,
} from "../../common/repository/post.repositroy";
import userRepositroy, {
  UserRepository,
} from "../../common/repository/user.repositroy";
import cacheService, {
  CahcheService,
} from "../../common/service/cache.service";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import { tokenService, TokenService } from "../../common/service/token.service";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";

import { createOtp } from "../../common/utils/otp";
import { IPost } from "../../common/interface/post.interface";
import { toObjectId } from "../../common/utils/objectid";
import {
  CreatePostDto,
  ListDto,
  ReactDto,
  UpdatePosttDto,
} from "./dto/post.dto";
import { Ipaginate } from "../../common/interface/paginate.interface";
import { PrivacyEnum } from "../../common/enum/post.enum";

export class PostService {
  private tokenservice: TokenService;
  private cacheservicve: CahcheService;
  private readonly cloudService: CloudService;
  private readonly friendRequestRepository: FriendRequestRepository;
  private readonly userRepository: UserRepository;
  private readonly postRepository: PostRepository;

  constructor() {
    this.tokenservice = tokenService;
    this.cacheservicve = cacheService;
    this.cloudService = cloudService;
    this.userRepository = userRepositroy;
    this.postRepository = postrepository;
    this.friendRequestRepository = friendRequestRepository;
  }
  private getPrivacy(user: HUser) {
    return {
      $or: [
        { privacy: PrivacyEnum.PUBLIC },
        { privacy: PrivacyEnum.ONLY_ME, createdBy: user._id },
        {
          privacy: PrivacyEnum.FRIENDS,
          createdBy: { $in: [user._id, ...user.friends] },
        },
      ],
    };
  }
  async create(
    { allowShare, privacy, content, mentions }: CreatePostDto["body"],
    user: HUser,
    files?: IFile[],
  ): Promise<IPost> {
    const folderId = createOtp();
    let attachments: string[] = [];
    if (
      mentions?.length &&
      (await this.userRepository.find({ filter: { _id: { $in: mentions } } }))
        .length != mentions.length
    ) {
      throw new NotFoundRequestException("some of mentions account not exist");
    }
    if (files?.length) {
      attachments = await this.cloudService.uploadAssets({
        files,
        path: `post/${folderId}`,
      });
    }
    const post = await this.postRepository.createOne({
      data: {
        folderId,
        content,
        attachments,
        allowShare,
        createdBy: user._id,
        privacy,
        mentions,
      },
    });
    return post;
  }

  async update(
    { postId }: UpdatePosttDto["params"],
    {
      allowShare,
      privacy,
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: UpdatePosttDto["body"],
    user: HUser,
    files: IFile[] = [],
  ): Promise<IPost> {
    if (
      mentions?.length &&
      (await this.userRepository.find({ filter: { _id: { $in: mentions } } }))
        .length != mentions.length
    ) {
      throw new NotFoundRequestException("some of mentions account not exist");
    }
    const post = await this.postRepository.findOne({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
    });
    if (!post) {
      throw new NotFoundRequestException("invalid post id");
    }
    removeAttachments = removeAttachments.filter((ele) =>
      post.attachments.includes(ele),
    );
    const postAttachmentsLength =
      post.attachments.length + files.length - removeAttachments.length;
    // if (postAttachmentsLength > 3) {
    //   throw new BadRequestException("post can't hold more than 3 files");
    // }
    const postContent = content ?? post.content;
    if (!postContent?.length && postAttachmentsLength < 1) {
      throw new BadRequestException("post can't be empty");
    }
    let newAttachments: string[] = [];
    if (files.length) {
      newAttachments = await this.cloudService.uploadAssets({
        files,
        path: `post/${post.folderId}`,
      });
    }
    const uPost = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId,
        createdBy: user._id,
        $expr: {
          $lte: [
            {
              $size: {
                $setUnion: [
                  {
                    $setDifference: ["$attachments", removeAttachments],
                  },
                  newAttachments,
                ],
              },
            },
            3,
          ],
        },
      },
      update: [
        {
          $set: {
            content: postContent,
            allowShare: allowShare ?? post.allowShare,
            privacy: privacy ?? post.privacy,
            mentions: {
              $setUnion: [
                {
                  $setDifference: [
                    "$mentions",
                    removeMentions.map((ele) => toObjectId(ele)),
                  ],
                },
                mentions.map((ele) => toObjectId(ele)),
              ],
            },
            attachments: {
              $setUnion: [
                {
                  $setDifference: ["$attachments", removeAttachments],
                },
                newAttachments,
              ],
            },
          },
        },
      ],
    });
    if (!uPost) {
      if (newAttachments?.length) {
        await this.cloudService.deleteAssets({ Keys: newAttachments });
      }
      throw new NotFoundRequestException("invalid post");
    }

    if (removeAttachments?.length) {
      await this.cloudService.deleteAssets({ Keys: removeAttachments });
    }
    return uPost;
  }

  async list(
    user: HUser,
    { limit, page, search }: ListDto["query"],
  ): Promise<Ipaginate<IPost>> {
    return await this.postRepository.paginate({
      filter: {
        ...this.getPrivacy(user),
      },
      page,
      limit,
    });
  }

  async react(
    user: HUser,
    { postId }: ReactDto["params"],
    { reaction }: ReactDto["body"],
  ) {
    const post = await this.postRepository.findOneAndUpdate({
      filter: {
        ...this.getPrivacy(user),
        _id: postId,
      },
      update: [
        {
          $set: {
            reactions: {
              $let: {
                vars: {
                  userReactions: {
                    $filter: {
                      input: "$reactions",
                      as: "item",
                      cond: { $eq: ["$$item.createdBy", user._id] },
                    },
                  },
                },
                in: {
                  $cond: [
                    { $gt: [{ size: "userReactions" }, 0] },
                    {
                      $cond: [
                        {
                          $eq: [
                            { $first: "userReactions.reactions" },
                            reaction,
                          ],
                        },
                        {
                          $filter: {
                            input: "$reactions",
                            as: "item",
                            cond: { $ne: ["$$item.createdBy", user._id] },
                          },
                        },
                        {
                          $map: {
                            input: "$reaction",
                            as: "item",
                            in: {
                              $cond: [
                                { $eq: ["$$item.createdBy", user._id] },
                                {
                                  $mergeObjects: [
                                    "$$item",
                                    {
                                      reaction,
                                      updatedAt: "$$NOW",
                                    },
                                  ],
                                },
                                "$$item",
                              ],
                            },
                          },
                        },
                      ],
                    },
                    {
                      $concatArrays: [
                        "$reactions",
                        [
                          {
                            createdBy: user._id,
                            reaction,
                            updatedAt: "$$NOW",
                            createdAt: "$$NOW",
                          },
                        ],
                      ],
                    },
                  ],
                },
              },
            },
          },
        },
      ],
    });
    if (!post) {
      throw new NotFoundRequestException("invalid postId");
    }
    return post;
  }
}

export const postService = new PostService();
