import express, { type Request, type Response } from 'express';

const app = express();
const PORT = 3000;

// This creates a simple route that the browser can visit
app.get('/', (req: Request, res: Response) => {
  res.send('Hello from the Backend! Everything is set up correctly.');
});

// This turns the server on
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});