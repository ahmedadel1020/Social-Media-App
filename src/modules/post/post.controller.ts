import { NextFunction, Request, Response, Router } from "express";
import { authentication } from "../../middleware/authentication.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";
import * as validators from "./post.validation";

import { validation } from "../../middleware/validation.middleware";
import { IResponse } from "../../common/interface/response.interface";
import { IPost } from "../../common/interface/post.interface";
import { postService, PostService } from "./post.service";
import { IFile } from "../../common/types/multer.types";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import {
  fileValidation,
  localFileUpload,
} from "../../common/utils/multer/local.multer";
import { updatePosttDto } from "./dto/post.dto";

const router = Router();

router.post(
  "/",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(validators.createPost),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPost>> => {
      const data = await postService.create(
        req.validate.body,
        req.user,
        req.files as IFile[],
      );
      return { data };
    },
  ),
);

router.patch(
  "/:postId",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(validators.updatePost),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IPost>> => {
      const data = await postService.update(
        req.params as updatePosttDto["params"],
        req.validate.body,
        req.user,
        req.files as IFile[],
      );
      return { data };
    },
  ),
);
export default router;
