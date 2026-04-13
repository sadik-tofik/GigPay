import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api', apiRoutes);

app.listen(PORT, () => {
  console.log(`\n💸 GigPay API Server`);
  console.log(`${'─'.repeat(40)}`);
  console.log(`  Port:    ${PORT}`);
  console.log(`  Network: Stellar Testnet`);
  console.log(`  Escrow:  ${process.env.PLATFORM_PUBLIC_KEY?.slice(0, 8) || 'NOT SET'}...`);
  console.log(`\n  Routes:`);
  console.log(`  GET  /api/tasks`);
  console.log(`  POST /api/tasks`);
  console.log(`  POST /api/tasks/:id/claim`);
  console.log(`  POST /api/tasks/:id/submit`);
  console.log(`  POST /api/tasks/:id/verify  ← AI agent`);
  console.log(`  GET  /api/payments`);
  console.log(`  GET  /api/stats\n`);
});

export default app;
