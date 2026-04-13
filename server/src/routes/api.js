import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db.js';
import { lockEscrow, releasePayment, getPlatformBalance } from '../services/stellar.js';
import { verifySubmission } from '../services/agent.js';

const router = Router();

// ── Stats & health ────────────────────────────────────────────────

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'GigPay API', version: '1.0.0' });
});

router.get('/stats', async (req, res) => {
  const [dbStats, balance] = await Promise.all([
    db.stats(),
    getPlatformBalance(),
  ]);
  res.json({ ...dbStats, escrowWallet: balance });
});

// ── Tasks ──────────────────────────────────────────────────────────

router.get('/tasks', (req, res) => {
  const { status, category } = req.query;
  let tasks = db.getAllTasks();
  if (status) tasks = tasks.filter(t => t.status === status);
  if (category) tasks = tasks.filter(t => t.category === category);
  res.json({ tasks, total: tasks.length });
});

router.get('/tasks/:id', (req, res) => {
  const task = db.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

router.post('/tasks', async (req, res) => {
  const { title, description, requirements, bounty, clientName, clientWallet, category, deadline } = req.body;

  if (!title || !bounty || !clientWallet) {
    return res.status(400).json({ error: 'title, bounty, and clientWallet are required' });
  }

  const taskId = uuidv4();

  // Lock funds into escrow
  const escrow = await lockEscrow(taskId, bounty, clientWallet);

  const task = db.createTask({
    id: taskId, title, description, requirements,
    bounty, clientName: clientName || 'Anonymous Client',
    clientWallet, category: category || 'general',
    deadline: deadline || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
  });

  db.updateTask(taskId, { escrowTxHash: escrow.txHash });

  res.status(201).json({
    task,
    escrow: {
      txHash: escrow.txHash,
      explorerUrl: escrow.explorerUrl,
      simulated: escrow.simulated || false,
    },
  });
});

// ── Claim task ────────────────────────────────────────────────────

router.post('/tasks/:id/claim', (req, res) => {
  const task = db.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.status !== 'open') return res.status(400).json({ error: `Task is ${task.status}` });

  const { freelancerWallet, freelancerName } = req.body;
  if (!freelancerWallet) return res.status(400).json({ error: 'freelancerWallet required' });

  const updated = db.updateTask(task.id, {
    status: 'claimed',
    claimedBy: freelancerName || 'Freelancer',
    freelancerWallet,
  });

  res.json(updated);
});

// ── Submit work ───────────────────────────────────────────────────

router.post('/tasks/:id/submit', (req, res) => {
  const task = db.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!['claimed'].includes(task.status)) {
    return res.status(400).json({ error: 'Task must be claimed before submitting' });
  }

  const { submissionUrl, submissionNote } = req.body;
  if (!submissionUrl && !submissionNote) {
    return res.status(400).json({ error: 'submissionUrl or submissionNote required' });
  }

  const updated = db.updateTask(task.id, {
    status: 'submitted',
    submissionUrl,
    submissionNote,
  });

  res.json(updated);
});

// ── AI Verification (the magic moment) ───────────────────────────

router.post('/tasks/:id/verify', async (req, res) => {
  const task = db.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.status !== 'submitted') {
    return res.status(400).json({ error: 'Task must be submitted first' });
  }

  db.updateTask(task.id, { status: 'verifying' });

  try {
    // Run AI verification
    const verification = await verifySubmission({
      task,
      submissionUrl: task.submissionUrl,
      submissionNote: task.submissionNote,
    });

    if (verification.decision === 'APPROVE') {
      // Release payment to freelancer
      const payout = await releasePayment(
        task.id,
        task.freelancerWallet,
        task.bounty
      );

      const updatedTask = db.updateTask(task.id, {
        status: 'paid',
        verificationResult: verification,
        payoutTxHash: payout.txHash,
      });

      db.logPayment({
        id: uuidv4(),
        taskId: task.id,
        taskTitle: task.title,
        freelancerWallet: task.freelancerWallet,
        amount: task.bounty,
        txHash: payout.txHash,
        explorerUrl: payout.explorerUrl,
        simulated: payout.simulated || false,
      });

      return res.json({
        task: updatedTask,
        verification,
        payout: {
          txHash: payout.txHash,
          explorerUrl: payout.explorerUrl,
          amount: task.bounty,
          currency: 'USDC',
          simulated: payout.simulated || false,
        },
      });
    } else {
      // Reject — funds stay in escrow (client can reclaim)
      const updatedTask = db.updateTask(task.id, {
        status: 'disputed',
        verificationResult: verification,
      });

      return res.json({ task: updatedTask, verification, payout: null });
    }
  } catch (err) {
    db.updateTask(task.id, { status: 'submitted' }); // revert
    console.error('Verify error:', err);
    res.status(500).json({ error: 'Verification failed', detail: err.message });
  }
});

// ── Payments feed ─────────────────────────────────────────────────

router.get('/payments', (req, res) => {
  res.json({ payments: db.getRecentPayments(30) });
});

export default router;
