import { NextFunction, Request, Response, Router } from "express";
import { authentication } from "../../middleware/authentication.middleware";
import { ResponseFormatter } from "../../middleware/response.middleware";
import * as validators from "./comment.validation";

import { validation } from "../../middleware/validation.middleware";
import { IResponse } from "../../common/interface/response.interface";
import { commentService } from "./comment.service";
import { IFile } from "../../common/types/multer.types";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import {
  fileValidation,
  localFileUpload,
} from "../../common/utils/multer/local.multer";
import { ListDto, UpdateCommentDto } from "./dto/comment.dto";
import { Ipaginate } from "../../common/interface/paginate.interface";
import { IComment } from "../../common/interface/";

const router = Router();

router.post(
  "/",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(validators.createComment),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.create(
        req.validate.body,
        req.user,
        req.files as IFile[],
      );
      return { data };
    },
  ),
);

router.patch(
  "/:commentId",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 3),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validation(validators.updateComment),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.update(
        req.params as UpdateCommentDto["params"],
        req.validate.body,
        req.user,
        req.files as IFile[],
      );
      return { data };
    },
  ),
);

router.get(
  "/",
  authentication(),
  validation(validators.list),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<Ipaginate<IComment>>> => {
      const data = await commentService.list(
        req.user,
        req.validate.query as ListDto["query"],
      );
      return { data };
    },
  ),
);

router.patch(
  "/:commentId/react",
  authentication(),
  validation(validators.react),
  ResponseFormatter(
    async (
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<IResponse<IComment>> => {
      const data = await commentService.react(
        req.user,
        req.validate.params,
        req.validate.body,
      );
      return { data };
    },
  ),
);
export default router;
