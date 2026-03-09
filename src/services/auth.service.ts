import { eq } from "drizzle-orm";
import { compare, hash } from "bcryptjs";
import { sign } from "jsonwebtoken";
import { db } from "../db";
import { users } from "../db/schema";
import { config } from "../config";
import type { JwtPayload } from "../types";

const SALT_ROUNDS = 12;

export interface SignupInput {
  email: string;
  password: string;
  name: string;
  role: "PARENT" | "MENTOR";
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authService = {
  async signup(input: SignupInput) {
    const existing = await db.query.users.findFirst({
      where: eq(users.email, input.email),
    });
    if (existing) {
      throw new Error("Email already registered");
    }

    const hashedPassword = await hash(input.password, SALT_ROUNDS);
    const [user] = await db
      .insert(users)
      .values({
        email: input.email,
        password: hashedPassword,
        name: input.name,
        role: input.role,
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        createdAt: users.createdAt,
      });

    const token = generateToken(user);
    return { user, token };
  },

  async login(input: LoginInput) {
    const user = await db.query.users.findFirst({
      where: eq(users.email, input.email),
    });
    if (!user) throw new Error("Invalid email or password");

    const valid = await compare(input.password, user.password);
    if (!valid) throw new Error("Invalid email or password");

    const token = generateToken(user);
    const { password: _pw, ...safeUser } = user;
    return { user: safeUser, token };
  },

  async me(userId: number) {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { password: false },
    });
    if (!user) throw new Error("User not found");
    return user;
  },
};

function generateToken(user: { id: number; email: string; role: "PARENT" | "MENTOR" }): string {
  const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
  return sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn } as Parameters<typeof sign>[2]);
}
