import {
  BadRequestException,
  NotFoundRequestException,
} from "../../common/exception/domain.exception";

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

import { toObjectId } from "../../common/utils/objectid";
import {
  CreateCommentDto,
  ListDto,
  ReactDto,
  UpdateCommentDto,
} from "./dto/comment.dto";
import { Ipaginate } from "../../common/interface/paginate.interface";
import { PrivacyEnum } from "../../common/enum/post.enum";
import {
  commentrepository,
  CommentRepository,
} from "../../common/repository/comment.repositroy";
import { IComment } from "../../common/interface/comment.interface";
import { randomUUID } from "node:crypto";

export class CommentService {
  private tokenservice: TokenService;
  private cacheservicve: CahcheService;
  private readonly cloudService: CloudService;
  private readonly postRepository: PostRepository;
  private readonly userRepository: UserRepository;
  private readonly CommentRepository: CommentRepository;

  constructor() {
    this.tokenservice = tokenService;
    this.cacheservicve = cacheService;
    this.cloudService = cloudService;
    this.userRepository = userRepositroy;
    this.CommentRepository = commentrepository;
    this.postRepository = postrepository;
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
    { content, mentions }: CreateCommentDto["body"],
    user: HUser,
    files?: IFile[],
  ): Promise<IComment> {
    const assetId = randomUUID();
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
        path: `Comment/${assetId}`,
      });
    }
    const Comment = await this.CommentRepository.createOne({
      data: {
        content,
        attachments,
        createdBy: user._id,
        mentions,
        assetId,
      },
    });
    return Comment;
  }

  async update(
    { commentId }: UpdateCommentDto["params"],
    {
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: UpdateCommentDto["body"],
    user: HUser,
    files: IFile[] = [],
  ): Promise<IComment> {
    if (
      mentions?.length &&
      (await this.userRepository.find({ filter: { _id: { $in: mentions } } }))
        .length != mentions.length
    ) {
      throw new NotFoundRequestException("some of mentions account not exist");
    }
    const Comment = await this.CommentRepository.findOne({
      filter: {
        _id: commentId,
        createdBy: user._id,
      },
    });
    if (!Comment) {
      throw new NotFoundRequestException("invalid Comment id");
    }
    removeAttachments = removeAttachments.filter((ele) =>
      Comment.attachments.includes(ele),
    );
    const CommentAttachmentsLength =
      Comment.attachments.length + files.length - removeAttachments.length;
    // if (CommentAttachmentsLength > 3) {
    //   throw new BadRequestException("Comment can't hold more than 3 files");
    // }
    const CommentContent = content ?? Comment.content;
    if (!CommentContent?.length && CommentAttachmentsLength < 1) {
      throw new BadRequestException("Comment can't be empty");
    }
    let newAttachments: string[] = [];
    if (files.length) {
      newAttachments = await this.cloudService.uploadAssets({
        files,
        path: `Comment/${Comment.assetId}`,
      });
    }
    const uComment = await this.CommentRepository.findOneAndUpdate({
      filter: {
        _id: commentId,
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
            content: CommentContent,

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
    if (!uComment) {
      if (newAttachments?.length) {
        await this.cloudService.deleteAssets({ Keys: newAttachments });
      }
      throw new NotFoundRequestException("invalid Comment");
    }

    if (removeAttachments?.length) {
      await this.cloudService.deleteAssets({ Keys: removeAttachments });
    }
    return uComment;
  }

  async list(
    user: HUser,
    { limit, page, search }: ListDto["query"],
  ): Promise<Ipaginate<IComment>> {
    return await this.CommentRepository.paginate({
      filter: {
        ...this.getPrivacy(user),
      },
      page,
      limit,
    });
  }

  async react(
    user: HUser,
    { commentId }: ReactDto["params"],
    { reaction }: ReactDto["body"],
  ) {
    const Comment = await this.CommentRepository.findOneAndUpdate({
      filter: {
        ...this.getPrivacy(user),
        _id: commentId,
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
    if (!Comment) {
      throw new NotFoundRequestException("invalid commentId");
    }
    return Comment;
  }
}

export const commentService = new CommentService();
