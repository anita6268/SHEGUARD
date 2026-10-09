import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';

export function signToken(userId) {
  return jwt.sign({ id: userId }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
