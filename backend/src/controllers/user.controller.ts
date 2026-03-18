// import prisma from "../config/db";
// import { AuthRequest } from "../middleware/auth.middleware";
// import { Response } from "express";

// export async function searchUsers(req: AuthRequest, res: Response) {
//   try {
//     const q = req.query.q as string;
//     if (q.trim() === "") {
//       return res.status(400).json({ message: "Query cannot be empty" });
//     }

//     const users = await prisma.user.findMany({
//       where: {
//         name: {
//           startsWith: q,
//         },
//       },
//       select: {
//         id: true,
//         name: true,
//         email: true,
//       },
//       take: 10,
//     });

//     res.status(200).json(users);
//   } catch (error) {
//     return res.status(500).json({ message: "Failed to search users" });
//   }
// }
