import prisma from "../config/db";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt"
import { Request, Response } from "express";

export async function regUser(req: Request,res: Response){
    let name: string = req.body.name;
    let email: string = req.body.email;
    let password: string = req.body.password;

    const userExists = await prisma.user.findUnique({
        where: {
            email: email
        }
    });

    if(userExists){
        return res.status(400).json({
            message: "Email already registered!"
        });
    }

    const saltRounds = 10;

    let hash = await bcrypt.hash(password, saltRounds);

    const newUser = await prisma.user.create({
        data: {
            name,
            email,
            passwordHash : hash
        }
    });

    return res.status(201).json({
        message: "User created",
        user: {
            name: newUser.name,
            email: newUser.email
        }
    });
}

export async function loginUser(req: Request,res: Response){
    let email: string = req.body.email;
    let password: string = req.body.password;

    const cur_user = await prisma.user.findUnique({
        where: {
            email: email
        }
    });

    if(!cur_user){
        return res.status(400).json({
            message: "User not registered"
        });
    }

    let checkPswd = await bcrypt.compare(password, cur_user.passwordHash);
    if (checkPswd) {
        // 1. Generate the token with the user's database ID
        const token = jwt.sign(
            { userId: cur_user.id }, 
            process.env.JWT_SECRET || "fallback_super_secret_key", 
            { expiresIn: "1d" }
        );

        // 2. Attach the token to a secure HTTP-only cookie
        res.cookie("jwt", token, {
            httpOnly: true, 
            maxAge: 24 * 60 * 60 * 1000 // 1 day in milliseconds
        });

        // 3. Send the success response
        return res.status(200).json({
            message: "Logged in successfully"
        });
    }

    return res.status(400).json({
        message: "Incorrect password"
    });
}