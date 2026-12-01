import { file } from "zod";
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
import { createPostDto, updatePosttDto } from "./dto/post.dto";
import { createOtp } from "../../common/utils/otp";
import { IPost } from "../../common/interface/post.interface";
import { toObjectId } from "../../common/utils/objectid";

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

  async create(
    { allowShare, privacy, content, mentions }: createPostDto["body"],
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
    { postId }: updatePosttDto["params"],
    {
      allowShare,
      privacy,
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: updatePosttDto["body"],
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
    if (postAttachmentsLength > 3) {
      throw new BadRequestException("post can't hold more than 3 files");
    }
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
}

export const postService = new PostService();
