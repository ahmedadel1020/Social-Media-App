import { NextFunction, Request, Response, Router } from "express";
import { authentication } from "../../middleware/authentication.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";
import { tokenTypeEnum } from "../../common/enum/security.enum";
import { userService } from "./user.service";
import { getIssuer } from "../../common/utils/issuer";
import da from "zod/v4/locales/da.js";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import {
  fileValidation,
  localFileUpload,
} from "../../common/utils/multer/local.multer";
import { StorageApproachEnum } from "../../common/enum/multer.enum";
import { IFile } from "../../common/types/multer.types";
import { IResponse } from "../../common/interface/response.interface";
import { Iuser } from "../../common/interface/user.interface";
import { validation } from "../../middleware/validation.middleware";
import * as validators from "./user.validation";
import { IFriendRequest } from "../../common/interface/friendRequest.interface";
import { AcceptFriendRequestDto } from "./dto/user.dto";
const router = Router();

router.get(
  "/",
  authentication(),
  ResponseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {},
  ),
);
router.post(
  "/rotate-token",
  authentication(tokenTypeEnum.REFREH),
  ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.rotateToken(
      req.payload,
      req.user,
      getIssuer(req),
    );
    return data;
  }),
);

router.patch(
  "/profile-image",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({
      storageApproach: StorageApproachEnum.MEMORY,
    }).single("attachment"),
    validation: fileValidation.image,
    customPath: "User",
  }),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<Iuser>> => {
      const data = await userService.profileImage(req.file as IFile, req.user);
      return { data };
    },
  ),
);

router.post(
  "/logout",
  authentication(),
  ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.logout(req.payload, req.user, req.body);
    return data;
  }),
);

router.post(
  "/send-friend-request",
  authentication(),
  validation(validators.sendFriendRequest),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IFriendRequest>> => {
      const data = await userService.sendFriendRequest(req.body, req.user);
      return { data };
    },
  ),
);

router.patch(
  "/accept-friend-request/:friendRequestId",
  authentication(),
  validation(validators.acceptFriendRequest),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IFriendRequest>> => {
      const data = await userService.acceptFriendRequest(
        req.params as AcceptFriendRequestDto,
        req.user,
      );
      return { data };
    },
  ),
);

router.patch(
  "/cancel-friend-request/:friendRequestId",
  authentication(),
  validation(validators.acceptFriendRequest),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IFriendRequest>> => {
      const data = await userService.acceptFriendRequest(
        req.params as AcceptFriendRequestDto,
        req.user,
      );
      return { data };
    },
  ),
);
export default router;
