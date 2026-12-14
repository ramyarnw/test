import { conflict, notFound } from '../../errors.js';
import { userRepository, type User } from './user.repository.js';
import type { CreateUserInput, UpdateUserInput } from './user.schema.js';

export const userService = {
  list(limit: number, offset: number): { items: User[]; total: number } {
    return userRepository.findAll(limit, offset);
  },

  get(id: string): User {
    const user = userRepository.findById(id);
    if (!user) throw notFound('User not found');
    return user;
  },

  create(input: CreateUserInput): User {
    // Check and insert run synchronously, so no other request can slip in between.
    if (userRepository.findByEmail(input.email)) {
      throw conflict('A user with this email already exists');
    }
    return userRepository.create(input);
  },

  update(id: string, input: UpdateUserInput): User {
    userService.get(id);

    if (input.email !== undefined) {
      const owner = userRepository.findByEmail(input.email);
      if (owner && owner.id !== id) {
        throw conflict('A user with this email already exists');
      }
    }

    const updated = userRepository.update(id, input);
    if (!updated) throw notFound('User not found');
    return updated;
  },

  remove(id: string): void {
    if (!userRepository.delete(id)) throw notFound('User not found');
  },
};
