import { postModel } from "../../DB/model/post.model";

import { IPost } from "../interface/post.interface";

import { DatabaseRepository } from "./base.repositroy";

export class PostRepository extends DatabaseRepository<IPost> {
  constructor() {
    super(postModel);
  }
}

export const postrepository = new PostRepository();
