import prisma from "../config/db";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { Request, Response } from "express";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_super_secret_key";
const REFRESH_SECRET =
  process.env.REFRESH_SECRET || "fallback_refresh_secret_key";

export async function regUser(req: Request, res: Response) {
  try {
    let name: string = req.body.name;
    let username: string = req.body.username;
    let email: string = req.body.email;
    let password: string = req.body.password;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const userExists = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (userExists) {
      return res.status(403).json({
        message: "User already registered!",
      });
    }

    const saltRounds = 10;

    let hash = await bcrypt.hash(password, saltRounds);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        username,
        passwordHash: hash,
      },
    });

    return res.status(201).json({
      message: "User created",
      user: {
        name: newUser.name,
        username: newUser.username,
        email: newUser.email,
      },
    });
  } catch (error) {
    console.log("Error registering user:", error);
    return res.status(500).json({
      message: "Registration failed",
    });
  }
}

export async function loginUser(req: Request, res: Response) {
  try {
    let email: string = req.body.email;
    let password: string = req.body.password;

    const current_user = await prisma.user.findUnique({
      where: {
        email: email,
      },
    });

    if (!current_user) {
      return res.status(400).json({
        message: "User not registered",
      });
    }

    let validPassword = await bcrypt.compare(
      password,
      current_user.passwordHash,
    );
    if (validPassword) {
      // Generate the token with the user's database ID
      const accessToken = jwt.sign(
        { userId: current_user.id, role: current_user.globalRole },
        JWT_SECRET,
        {
          expiresIn: "15m",
        },
      );
      const refreshToken = jwt.sign(
        { userId: current_user.id },
        REFRESH_SECRET,
        {
          expiresIn: "7d",
        },
      );

      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: current_user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      // Attach the token to a secure HTTP-only cookie
      res.cookie("jwt", accessToken, {
        httpOnly: true,
        maxAge: 15 * 60 * 1000, // 15 minutes in milliseconds
      });
      res.cookie("refreshJwt", refreshToken, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      }); // 7 days in milliseconds

      // Send the success response
      return res.status(200).json({
        message: "Logged in successfully",
      });
    }

    return res.status(400).json({
      message: "Incorrect email or password",
    });
  } catch (error) {
    console.log("Error logging in user:", error);
    return res.status(500).json({
      error: "Login failed",
    });
  }
}

export async function refreshToken(req: Request, res: Response) {
  try {
    const token = req.cookies.refreshJwt;
    if (!token) {
      return res.status(401).json({
        message: "No token provided",
      });
    }

    // If user has logged out, the storedToken won't exist and thus we can't have access
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: token },
    });
    if (!storedToken) {
      return res.status(403).json({
        message: "Invalid refresh token",
      });
    }

    const decoded = jwt.verify(token, REFRESH_SECRET) as {
      userId: number;
      role: string;
    };

    const newAcessToken = jwt.sign(
      { userId: decoded.userId, role: decoded.role },
      JWT_SECRET,
      { expiresIn: "15m" },
    );

    res.cookie("jwt", newAcessToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000, // 15 minutes in milliseconds
    });

    res.status(200).json({ message: "Access token refreshed" });
  } catch (error) {
    console.log("Error refreshing token:", error);
    return res.status(403).json({
      message: "Invalid refresh token",
    });
  }
}

export async function logoutUser(req: Request, res: Response) {
  try {
    const token = req.cookies.refreshJwt;
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token: token } });
    }
    res.clearCookie("jwt");
    res.clearCookie("refreshJwt");
    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log("Error logging out user:", error);
    return res.status(500).json({ message: "Logout failed" });
  }
}
