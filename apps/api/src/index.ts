import express from 'express';
import cors from 'cors';
import { router as healthRouter } from './routes/health';

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.PORT ? Number(process.env.PORT) : 3000;

app.use('/health', healthRouter);

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on ${port}`);
});
