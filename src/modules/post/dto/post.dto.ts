import { z } from "zod";
import { createPost, updatePost } from "../post.validation";

export type createPostDto = z.infer<ReturnType<typeof createPost>>;
export type updatePosttDto = z.infer<ReturnType<typeof updatePost>>;
