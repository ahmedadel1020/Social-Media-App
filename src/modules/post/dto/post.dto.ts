import { z } from "zod";
import { createPost, list, react, updatePost } from "../post.validation";

export type CreatePostDto = z.infer<ReturnType<typeof createPost>>;
export type UpdatePosttDto = z.infer<ReturnType<typeof updatePost>>;
export type ListDto = z.infer<ReturnType<typeof list>>;
export type ReactDto = z.infer<ReturnType<typeof react>>;
