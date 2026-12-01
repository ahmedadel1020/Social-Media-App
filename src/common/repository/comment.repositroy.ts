import { CommentModel } from "../../DB/model/comment.model";
import { IComment } from "../interface/comment.interface";
import { DatabaseRepository } from "./base.repositroy";

export class CommentRepository extends DatabaseRepository<IComment> {
  constructor() {
    super(CommentModel);
  }
}

export const commentrepository = new CommentRepository();
