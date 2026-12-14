import type { Request, Response } from 'express';
import { getInput } from '../../middleware/validate.js';
import { userService } from './user.service.js';
import type {
  CreateUserInput,
  ListUsersQuery,
  UpdateUserInput,
  UserIdParams,
} from './user.schema.js';

export const userController = {
  list(_req: Request, res: Response): void {
    const { query } = getInput<{ query: ListUsersQuery }>(res);
    const { items, total } = userService.list(query.limit, query.offset);
    res.json({
      data: items,
      meta: { total, limit: query.limit, offset: query.offset },
    });
  },

  get(_req: Request, res: Response): void {
    const { params } = getInput<{ params: UserIdParams }>(res);
    res.json(userService.get(params.id));
  },

  create(_req: Request, res: Response): void {
    const { body } = getInput<{ body: CreateUserInput }>(res);
    res.status(201).json(userService.create(body));
  },

  update(_req: Request, res: Response): void {
    const { params, body } = getInput<{ params: UserIdParams; body: UpdateUserInput }>(res);
    res.json(userService.update(params.id, body));
  },

  remove(_req: Request, res: Response): void {
    const { params } = getInput<{ params: UserIdParams }>(res);
    userService.remove(params.id);
    res.status(204).end();
  },
};
