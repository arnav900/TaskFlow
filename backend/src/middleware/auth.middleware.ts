import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_super_secret_key";

export interface AuthRequest extends Request {
  user?: { userId: number; role: string };
}

export function reqAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies.jwt;
  if (!token) {
    return res.status(401).json({
      message: "Unauthorised: Please login!",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: number;
      role: string;
    };
    req.user = decoded;
    next();
  } catch (error) {
    console.log("Error verifying token:", error);
    return res.status(401).json({
      message: "Unauthorised: Login first",
    });
  }
}
