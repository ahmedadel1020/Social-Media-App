import { z } from "zod";
import {
  createComment,
  list,
  react,
  updateComment,
} from "../comment.validation";

export type CreateCommentDto = z.infer<ReturnType<typeof createComment>>;
export type UpdateCommentDto = z.infer<ReturnType<typeof updateComment>>;
export type ListDto = z.infer<ReturnType<typeof list>>;
export type ReactDto = z.infer<ReturnType<typeof react>>;
