import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { userController } from './user.controller.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamsSchema,
} from './user.schema.js';

export const userRouter = Router();

userRouter.get(
  '/',
  validate({ query: listUsersQuerySchema }),
  userController.list,
);

userRouter.post(
  '/',
  validate({ body: createUserSchema }),
  userController.create,
);

userRouter.get(
  '/:id',
  validate({ params: userIdParamsSchema }),
  userController.get,
);

userRouter.patch(
  '/:id',
  validate({ params: userIdParamsSchema, body: updateUserSchema }),
  userController.update,
);

userRouter.delete(
  '/:id',
  validate({ params: userIdParamsSchema }),
  userController.remove,
);
