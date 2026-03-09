import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
    userId?: string;
}

export function reqAuth(req: AuthRequest, res: Response, next: NextFunction){
    const token = req.cookies.jwt;
    if(!token){
        return res.status(401).json({
            message:"Unauthorised: Please login!"
        });
    }

    try{
        const decoded = jwt.verify(token,process.env.JWT_SECRET || "fallback_super_secret_key") as {userId: string};
        req.userId = decoded.userId;
        next();
    }
    catch(error){
        return res.status(401).json({
            message:"Unauthorised: Login first"
        });
    }
}