import { randomUUID } from 'node:crypto';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export type NewUser = Pick<User, 'name' | 'email'>;
export type UserPatch = Partial<NewUser>;

// In-memory store. Data is lost on restart.
const users = new Map<string, User>();

export const userRepository = {
  findAll(limit: number, offset: number): { items: User[]; total: number } {
    const all = Array.from(users.values());
    return {
      items: all.slice(offset, offset + limit),
      total: all.length,
    };
  },

  findById(id: string): User | undefined {
    return users.get(id);
  },

  findByEmail(email: string): User | undefined {
    for (const user of users.values()) {
      if (user.email === email) return user;
    }
    return undefined;
  },

  create(data: NewUser): User {
    const now = new Date().toISOString();
    const user: User = {
      id: randomUUID(),
      name: data.name,
      email: data.email,
      createdAt: now,
      updatedAt: now,
    };
    users.set(user.id, user);
    return user;
  },

  update(id: string, patch: UserPatch): User | undefined {
    const existing = users.get(id);
    if (!existing) return undefined;
    const updated: User = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    users.set(id, updated);
    return updated;
  },

  delete(id: string): boolean {
    return users.delete(id);
  },

  clear(): void {
    users.clear();
  },
};
