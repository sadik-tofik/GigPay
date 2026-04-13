/**
 * GigPay — In-memory store
 * Production: replace with Postgres / PlanetScale
 */

export const db = {
  tasks: new Map(),
  escrows: new Map(),
  payments: new Map(),

  // ── Tasks ──────────────────────────────────────
  createTask(data) {
    const task = {
      id: data.id,
      title: data.title,
      description: data.description,
      requirements: data.requirements,
      bounty: data.bounty,          // USDC amount as string e.g. "25.00"
      currency: 'USDC',
      clientName: data.clientName,
      clientWallet: data.clientWallet,
      category: data.category,
      deadline: data.deadline,
      status: 'open',               // open | claimed | submitted | verifying | paid | disputed
      claimedBy: null,
      freelancerWallet: null,
      submissionUrl: null,
      submissionNote: null,
      escrowTxHash: null,
      payoutTxHash: null,
      verificationResult: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.tasks.set(task.id, task);
    return task;
  },

  getTask(id) { return this.tasks.get(id) || null; },

  getAllTasks() {
    return [...this.tasks.values()].sort((a, b) => b.createdAt - a.createdAt);
  },

  updateTask(id, updates) {
    const task = this.tasks.get(id);
    if (!task) return null;
    Object.assign(task, updates, { updatedAt: Date.now() });
    this.tasks.set(id, task);
    return task;
  },

  // ── Payments log (for the live feed) ──────────
  logPayment(data) {
    const p = { ...data, timestamp: Date.now() };
    this.payments.set(data.id, p);
    return p;
  },

  getRecentPayments(limit = 20) {
    return [...this.payments.values()]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  },

  stats() {
    const tasks = [...this.tasks.values()];
    const payments = [...this.payments.values()];
    return {
      totalTasks: tasks.length,
      openTasks: tasks.filter(t => t.status === 'open').length,
      completedTasks: tasks.filter(t => t.status === 'paid').length,
      totalPaidOut: payments
        .reduce((s, p) => s + parseFloat(p.amount || 0), 0)
        .toFixed(2),
      totalPayments: payments.length,
    };
  },
};

// ── Seed with realistic demo tasks ──────────────────────────────
import { v4 as uuidv4 } from 'uuid';

const seed = [
  {
    id: uuidv4(),
    title: 'Build a responsive landing page for SaaS product',
    description: 'We need a clean, conversion-focused landing page for our project management SaaS. Should include hero section, features, pricing, and CTA.',
    requirements: 'Next.js or plain HTML/CSS. Mobile responsive. Fast load time. Deliver as a GitHub repo with clear README.',
    bounty: '120.00',
    clientName: 'Acme Corp',
    clientWallet: 'GDEMO1CLIENTWALLET111111111111111111111111111111111111111',
    category: 'design',
    deadline: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Write 5 SEO blog posts about AI tools',
    description: 'Need 5 well-researched blog posts (1000–1500 words each) covering different AI productivity tools. Target keyword: "best AI tools for [topic]".',
    requirements: 'Original content, no AI-generated text, proper citations, Google Docs delivery.',
    bounty: '75.00',
    clientName: 'ContentFirst Agency',
    clientWallet: 'GDEMO2CLIENTWALLET111111111111111111111111111111111111111',
    category: 'writing',
    deadline: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Fix critical bug in Node.js payment API',
    description: 'Our Stripe webhook handler occasionally misses events under high load. Need a senior dev to diagnose and fix the race condition.',
    requirements: 'Node.js/Express experience required. Deliver fix + unit tests + explanation of root cause.',
    bounty: '200.00',
    clientName: 'PayFlow Inc',
    clientWallet: 'GDEMO3CLIENTWALLET111111111111111111111111111111111111111',
    category: 'engineering',
    deadline: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Design a mobile app UI for fitness tracking',
    description: 'Need 8 polished Figma screens for a fitness tracking app. Workout log, progress charts, profile, settings. Modern, energetic aesthetic.',
    requirements: 'Figma file with components, auto-layout, and exported assets. Include a style guide.',
    bounty: '95.00',
    clientName: 'FitTrack Labs',
    clientWallet: 'GDEMO4CLIENTWALLET111111111111111111111111111111111111111',
    category: 'design',
    deadline: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: uuidv4(),
    title: 'Translate marketing copy EN → Spanish (LATAM)',
    description: 'Translate our entire website copy (approx 3000 words) from English to Spanish targeting Latin American markets. Tone: professional but friendly.',
    requirements: 'Native LATAM Spanish speaker preferred. Maintain brand voice. Deliver in Google Docs with original side-by-side.',
    bounty: '45.00',
    clientName: 'GlobalReach Marketing',
    clientWallet: 'GDEMO5CLIENTWALLET111111111111111111111111111111111111111',
    category: 'translation',
    deadline: new Date(Date.now() + 6 * 24 * 3600 * 1000).toISOString(),
  },
];

seed.forEach(s => db.createTask(s));
