import express from "express";
import cookieParser from "cookie-parser";

const app = express();
const port = 5000;

app.use(express.json());

app.use(cookieParser());

app.get("/", (req, res) => {
    res.json({ message: "Hello world!" }); 
});

app.listen(port, () => {
    console.log("Insert your success message here");
});