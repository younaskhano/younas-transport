import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db';
import { Role, User } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

export interface JWTPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string | null;
  avatar: string | null;
  isActive: boolean;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export async function getUserFromToken(token: string): Promise<AuthUser | null> {
  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      phone: true,
      avatar: true,
      isActive: true,
    },
  });

  return user;
}

export function hasPermission(userRole: Role, requiredRoles: Role[]): boolean {
  return requiredRoles.includes(userRole);
}

export function getRolePermissions(role: Role): string[] {
  const permissions: Record<Role, string[]> = {
    ADMIN: [
      'view_dashboard',
      'manage_trucks',
      'manage_drivers',
      'manage_trips',
      'manage_orders',
      'view_analytics',
      'manage_users',
      'manage_settings',
    ],
    DISPATCHER: [
      'view_dashboard',
      'view_trucks',
      'manage_drivers',
      'manage_trips',
      'manage_orders',
      'view_analytics',
    ],
    DRIVER: [
      'view_assigned_trips',
      'update_trip_status',
      'view_own_profile',
    ],
  };
  return permissions[role] || [];
}
