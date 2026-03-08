import {prisma} from "../config/db";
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