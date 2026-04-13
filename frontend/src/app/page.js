'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Zap, Shield, Clock, CheckCircle, XCircle,
  ExternalLink, Plus, ChevronRight, Activity, Wallet,
  Star, ArrowRight, Loader2, AlertCircle, Search, Filter
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const EXPERT = 'https://stellar.expert/explorer/testnet';

const CATEGORIES = ['all','engineering','design','writing','translation','general'];
const CAT_LABELS = { engineering:'⚙️ Engineering', design:'🎨 Design', writing:'✍️ Writing', translation:'🌐 Translation', general:'📦 General' };

function ago(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  return `${Math.floor(s/3600)}h ago`;
}

function daysLeft(deadline) {
  const d = Math.ceil((new Date(deadline) - Date.now()) / 86400000);
  return d <= 0 ? 'Expired' : `${d}d left`;
}

function StatusBadge({ status }) {
  const labels = { open:'Open', claimed:'Claimed', submitted:'Under Review', verifying:'AI Verifying…', paid:'Paid ✓', disputed:'Disputed' };
  return (
    <span className={`status-${status} text-xs font-medium px-2.5 py-1 rounded-full border`}>
      {labels[status] || status}
    </span>
  );
}

function CatBadge({ cat }) {
  return <span className={`cat-${cat} text-xs font-medium px-2 py-0.5 rounded-md`}>{CAT_LABELS[cat] || cat}</span>;
}

function StatCard({ label, value, sub, color = 'text-white' }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <p className="text-xs text-muted uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </div>
  );
}

function TaskCard({ task, onSelect }) {
  return (
    <div
      onClick={() => onSelect(task)}
      className="bg-card border border-border rounded-xl p-5 cursor-pointer hover:border-brand-500/40 hover:bg-card/80 transition-all duration-200 group animate-fade-up"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white text-sm leading-snug group-hover:text-brand-500 transition-colors line-clamp-2">
            {task.title}
          </h3>
          <p className="text-xs text-muted mt-1">{task.clientName}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-lg font-bold text-brand-500">${task.bounty}</div>
          <div className="text-xs text-muted">USDC</div>
        </div>
      </div>

      <p className="text-xs text-muted leading-relaxed line-clamp-2 mb-4">
        {task.description}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CatBadge cat={task.category} />
          <StatusBadge status={task.status} />
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {daysLeft(task.deadline)}
          </span>
          <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>

      {task.escrowTxHash && (
        <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-1.5 text-xs text-muted/60">
          <Shield size={10} className="text-brand-500/60" />
          <span className="font-mono">Escrow: {task.escrowTxHash.slice(0,16)}…</span>
        </div>
      )}
    </div>
  );
}

function TaskModal({ task, onClose, onRefresh }) {
  const [step, setStep] = useState('view'); // view | claim | submit | verifying | result
  const [freelancerWallet, setFreelancerWallet] = useState('');
  const [freelancerName, setFreelancerName] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const current = task;

  async function claim() {
    if (!freelancerWallet) return setError('Wallet address required');
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/tasks/${current.id}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freelancerWallet, freelancerName }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      onRefresh();
      setStep('view');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function submit() {
    if (!submissionUrl && !submissionNote) return setError('Provide a URL or notes');
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/tasks/${current.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionUrl, submissionNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      onRefresh();
      setStep('view');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function verify() {
    setLoading(true); setError(''); setStep('verifying');
    try {
      const res = await fetch(`${API}/api/tasks/${current.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      setStep('result');
      onRefresh();
    } catch (e) { setError(e.message); setStep('view'); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex-1 pr-4">
            <div className="flex items-center gap-2 mb-2">
              <CatBadge cat={current.category} />
              <StatusBadge status={current.status} />
            </div>
            <h2 className="font-bold text-white text-lg leading-snug">{current.title}</h2>
            <p className="text-sm text-muted mt-1">by {current.clientName}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-3xl font-bold text-brand-500">${current.bounty}</div>
            <div className="text-xs text-muted">USDC bounty</div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">

          {step === 'verifying' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-stellar/10 flex items-center justify-center mx-auto mb-4">
                <Loader2 size={28} className="text-stellar animate-spin" />
              </div>
              <p className="font-semibold text-white">AI Agent Verifying Submission…</p>
              <p className="text-sm text-muted mt-2">Oxlo AI is reviewing the work against requirements.</p>
              <p className="text-xs text-muted mt-1">This takes ~10 seconds</p>
            </div>
          )}

          {step === 'result' && result && (
            <div className="space-y-4">
              {/* Verdict */}
              <div className={`rounded-xl p-5 border ${result.verification.decision === 'APPROVE' ? 'bg-brand-500/10 border-brand-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                <div className="flex items-center gap-3 mb-3">
                  {result.verification.decision === 'APPROVE'
                    ? <CheckCircle size={24} className="text-brand-500" />
                    : <XCircle size={24} className="text-red-400" />}
                  <div>
                    <p className={`font-bold text-lg ${result.verification.decision === 'APPROVE' ? 'text-brand-500' : 'text-red-400'}`}>
                      {result.verification.decision === 'APPROVE' ? 'Work Approved — Payment Released!' : 'Work Rejected'}
                    </p>
                    <p className="text-sm text-muted">Confidence: {Math.round((result.verification.confidence || 0.8) * 100)}%</p>
                  </div>
                </div>
                <p className="text-sm text-white/80 leading-relaxed">{result.verification.summary}</p>
              </div>

              {/* Reasoning */}
              {result.verification.reasoning && (
                <div className="bg-surface rounded-xl p-4">
                  <p className="text-xs text-muted uppercase tracking-wider mb-2">AI Reasoning</p>
                  <p className="text-sm text-white/70 leading-relaxed">{result.verification.reasoning}</p>
                </div>
              )}

              {/* Checklist */}
              {result.verification.checklist?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted uppercase tracking-wider">Requirements Check</p>
                  {result.verification.checklist.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      {item.met
                        ? <CheckCircle size={14} className="text-brand-500 flex-shrink-0 mt-0.5" />
                        : <XCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />}
                      <span className={item.met ? 'text-white/70' : 'text-red-400/80'}>{item.requirement}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Tx hash */}
              {result.payout?.txHash && (
                <div className="bg-surface rounded-xl p-4">
                  <p className="text-xs text-muted uppercase tracking-wider mb-2">Stellar Transaction</p>
                  <a
                    href={result.payout.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm font-mono text-brand-500 hover:text-brand-400 transition-colors"
                  >
                    <span className="truncate">{result.payout.txHash}</span>
                    <ExternalLink size={12} className="flex-shrink-0" />
                  </a>
                  {result.payout.simulated && (
                    <p className="text-xs text-muted mt-1">* Simulated tx (fund escrow wallet with USDC for real txns)</p>
                  )}
                </div>
              )}

              <button onClick={onClose} className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-colors">
                Close
              </button>
            </div>
          )}

          {step === 'view' && (
            <>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-white/70 leading-relaxed">{current.description}</p>
              </div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider mb-2">Requirements</p>
                <p className="text-sm text-white/70 leading-relaxed">{current.requirements}</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-surface rounded-lg p-3 text-center">
                  <p className="text-xs text-muted">Deadline</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{daysLeft(current.deadline)}</p>
                </div>
                <div className="bg-surface rounded-lg p-3 text-center">
                  <p className="text-xs text-muted">Bounty</p>
                  <p className="text-sm font-semibold text-brand-500 mt-0.5">${current.bounty} USDC</p>
                </div>
                <div className="bg-surface rounded-lg p-3 text-center">
                  <p className="text-xs text-muted">Escrow</p>
                  <p className="text-sm font-semibold text-white mt-0.5 flex items-center justify-center gap-1">
                    <Shield size={12} className="text-brand-500" /> Locked
                  </p>
                </div>
              </div>

              {current.escrowTxHash && (
                <a
                  href={`${EXPERT}/tx/${current.escrowTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs font-mono text-muted hover:text-brand-500 transition-colors"
                >
                  <Shield size={11} /> Escrow tx: {current.escrowTxHash.slice(0, 24)}…
                  <ExternalLink size={10} />
                </a>
              )}

              {current.submissionUrl && (
                <div className="bg-surface rounded-xl p-4">
                  <p className="text-xs text-muted uppercase tracking-wider mb-2">Submission</p>
                  <a href={current.submissionUrl} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-brand-500 hover:underline flex items-center gap-1">
                    {current.submissionUrl} <ExternalLink size={11} />
                  </a>
                  {current.submissionNote && <p className="text-xs text-muted mt-2">{current.submissionNote}</p>}
                </div>
              )}

              {current.verificationResult && (
                <div className="bg-surface rounded-xl p-4">
                  <p className="text-xs text-muted uppercase tracking-wider mb-2">Verification</p>
                  <p className="text-sm text-white/70">{current.verificationResult.summary}</p>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">
                  <AlertCircle size={14} /> {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={onClose} className="flex-1 py-2.5 border border-border rounded-xl text-sm text-muted hover:text-white transition-colors">
                  Close
                </button>
                {current.status === 'open' && (
                  <button onClick={() => setStep('claim')} className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-colors text-sm">
                    Claim Task
                  </button>
                )}
                {current.status === 'claimed' && (
                  <button onClick={() => setStep('submit')} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-colors text-sm">
                    Submit Work
                  </button>
                )}
                {current.status === 'submitted' && (
                  <button onClick={verify} disabled={loading} className="flex-1 py-2.5 bg-stellar hover:bg-stellar/80 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                    Run AI Verification
                  </button>
                )}
              </div>
            </>
          )}

          {step === 'claim' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted uppercase tracking-wider block mb-2">Your Name</label>
                <input value={freelancerName} onChange={e => setFreelancerName(e.target.value)}
                  placeholder="e.g. Alex Chen"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
              </div>
              <div>
                <label className="text-xs text-muted uppercase tracking-wider block mb-2">Your Stellar Wallet Address *</label>
                <input value={freelancerWallet} onChange={e => setFreelancerWallet(e.target.value)}
                  placeholder="G... (your public key)"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
                <p className="text-xs text-muted mt-1">Payment will be sent to this address upon approval</p>
              </div>
              {error && <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2"><AlertCircle size={14}/>{error}</div>}
              <div className="flex gap-3">
                <button onClick={() => { setStep('view'); setError(''); }} className="flex-1 py-2.5 border border-border rounded-xl text-sm text-muted">Back</button>
                <button onClick={claim} disabled={loading} className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
                  {loading && <Loader2 size={14} className="animate-spin" />} Claim Task
                </button>
              </div>
            </div>
          )}

          {step === 'submit' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted uppercase tracking-wider block mb-2">Submission URL</label>
                <input value={submissionUrl} onChange={e => setSubmissionUrl(e.target.value)}
                  placeholder="https://github.com/you/project"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-blue-500/50" />
              </div>
              <div>
                <label className="text-xs text-muted uppercase tracking-wider block mb-2">Notes to Client</label>
                <textarea value={submissionNote} onChange={e => setSubmissionNote(e.target.value)}
                  placeholder="Describe what you delivered, any key decisions made, how to review..."
                  rows={4}
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-blue-500/50 resize-none" />
              </div>
              {error && <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2"><AlertCircle size={14}/>{error}</div>}
              <div className="flex gap-3">
                <button onClick={() => { setStep('view'); setError(''); }} className="flex-1 py-2.5 border border-border rounded-xl text-sm text-muted">Back</button>
                <button onClick={submit} disabled={loading} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
                  {loading && <Loader2 size={14} className="animate-spin" />} Submit Work
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PostTaskModal({ onClose, onRefresh }) {
  const [form, setForm] = useState({ title:'', description:'', requirements:'', bounty:'', clientName:'', clientWallet:'', category:'general', deadline:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function post() {
    if (!form.title || !form.bounty || !form.clientWallet) return setError('Title, bounty, and wallet are required');
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, deadline: form.deadline || new Date(Date.now() + 7*86400000).toISOString() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(data);
      onRefresh();
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  if (success) return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-brand-500/10 flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={32} className="text-brand-500" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Task Posted!</h3>
        <p className="text-muted text-sm mb-4">USDC locked in Stellar escrow. Freelancers can now claim your task.</p>
        {success.escrow?.txHash && (
          <a href={success.escrow.explorerUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs font-mono text-brand-500 hover:underline flex items-center justify-center gap-1 mb-6">
            Escrow tx: {success.escrow.txHash.slice(0,20)}… <ExternalLink size={10} />
          </a>
        )}
        <button onClick={() => { onClose(); }} className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-colors">
          Done
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-bold text-white text-lg">Post a Task</h2>
          <button onClick={onClose} className="text-muted hover:text-white text-xl leading-none">×</button>
        </div>
        <div className="p-6 space-y-4">
          {[
            { label: 'Task Title *', key: 'title', placeholder: 'e.g. Build a landing page for our SaaS' },
            { label: 'Description *', key: 'description', placeholder: 'What do you need done?', multi: true },
            { label: 'Requirements *', key: 'requirements', placeholder: 'Specific deliverables, format, tools...', multi: true },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs text-muted uppercase tracking-wider block mb-2">{f.label}</label>
              {f.multi
                ? <textarea value={form[f.key]} onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder} rows={3}
                    className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50 resize-none" />
                : <input value={form[f.key]} onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder}
                    className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />}
            </div>
          ))}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-muted uppercase tracking-wider block mb-2">Bounty (USDC) *</label>
              <input type="number" value={form.bounty} onChange={e => set('bounty', e.target.value)} placeholder="50.00"
                className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
            </div>
            <div>
              <label className="text-xs text-muted uppercase tracking-wider block mb-2">Category</label>
              <select value={form.category} onChange={e => set('category', e.target.value)}
                className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-500/50">
                {CATEGORIES.filter(c=>c!=='all').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-muted uppercase tracking-wider block mb-2">Your Name</label>
            <input value={form.clientName} onChange={e => set('clientName', e.target.value)} placeholder="Company or name"
              className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
          </div>
          <div>
            <label className="text-xs text-muted uppercase tracking-wider block mb-2">Your Stellar Wallet *</label>
            <input value={form.clientWallet} onChange={e => set('clientWallet', e.target.value)} placeholder="G... (your public key)"
              className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
          </div>
          {error && <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2"><AlertCircle size={14}/>{error}</div>}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-3 border border-border rounded-xl text-sm text-muted hover:text-white transition-colors">Cancel</button>
            <button onClick={post} disabled={loading} className="flex-1 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2">
              {loading ? <Loader2 size={14} className="animate-spin"/> : <Shield size={14}/>}
              Lock & Post Task
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [tasks, setTasks] = useState([]);
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({});
  const [selected, setSelected] = useState(null);
  const [showPost, setShowPost] = useState(false);
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [serverOk, setServerOk] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [tRes, pRes, sRes] = await Promise.all([
        fetch(`${API}/api/tasks`),
        fetch(`${API}/api/payments`),
        fetch(`${API}/api/stats`),
      ]);
      if (tRes.ok) { const d = await tRes.json(); setTasks(d.tasks || []); setServerOk(true); }
      if (pRes.ok) { const d = await pRes.json(); setPayments(d.payments || []); }
      if (sRes.ok) { const d = await sRes.json(); setStats(d); }
    } catch { setServerOk(false); }
  }, []);

  useEffect(() => { fetchAll(); const i = setInterval(fetchAll, 5000); return () => clearInterval(i); }, [fetchAll]);

  const filtered = tasks.filter(t => {
    if (cat !== 'all' && t.category !== cat) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // If user selects a task, refresh it from server
  const refreshSelected = async () => {
    if (selected) {
      const res = await fetch(`${API}/api/tasks/${selected.id}`);
      if (res.ok) setSelected(await res.json());
    }
    fetchAll();
  };

  return (
    <div className="min-h-screen bg-surface">

      {/* Nav */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <span className="font-bold text-white text-lg">Gig<span className="text-brand-500">Pay</span></span>
            <span className="hidden sm:block text-xs text-muted border border-border rounded-full px-3 py-1">Stellar Testnet · USDC</span>
          </div>
          <div className="flex items-center gap-3">
            <div className={`text-xs px-3 py-1.5 rounded-full border flex items-center gap-1.5 ${serverOk === true ? 'status-open' : serverOk === false ? 'status-disputed' : 'status-claimed'}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {serverOk === true ? 'API live' : serverOk === false ? 'API offline' : 'Connecting…'}
            </div>
            <button onClick={() => setShowPost(true)}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-xl transition-colors">
              <Plus size={15} /> Post Task
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="bg-gradient-to-b from-card to-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-14 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-brand-500 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 mb-6">
            <Shield size={12} /> Trustless escrow on Stellar · AI-verified payouts
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold text-white leading-tight mb-4">
            Get paid the moment<br />your work is approved
          </h1>
          <p className="text-lg text-muted max-w-2xl mx-auto mb-10">
            Companies lock USDC in escrow. Freelancers complete the work. Our AI agent verifies it. Stellar pays you instantly — no middleman, no waiting, no 20% cut.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
            <StatCard label="Open Tasks" value={stats.openTasks ?? '—'} color="text-brand-500" />
            <StatCard label="Total Bounties" value={stats.totalTasks ? `$${(parseFloat(stats.totalPaidOut||0)+50).toFixed(0)}` : '—'} sub="USDC locked" color="text-white" />
            <StatCard label="Paid Out" value={stats.totalPaidOut ? `$${stats.totalPaidOut}` : '$0'} sub="USDC" color="text-brand-500" />
            <StatCard label="Fee" value="<1%" sub="vs Upwork's 20%" color="text-white" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Task Board */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-white text-xl">Task Board</h2>
              <span className="text-xs text-muted">{filtered.length} tasks</span>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…"
                  className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-muted focus:outline-none focus:border-brand-500/50" />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {CATEGORIES.map(c => (
                  <button key={c} onClick={() => setCat(c)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${cat === c ? 'bg-brand-600 text-white' : 'bg-card border border-border text-muted hover:text-white'}`}>
                    {c === 'all' ? 'All' : CAT_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-16 text-muted">
                <Briefcase size={32} className="mx-auto mb-3 opacity-40" />
                <p>No tasks found</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {filtered.map(t => <TaskCard key={t.id} task={t} onSelect={setSelected} />)}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">

            {/* How it works */}
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="font-bold text-white mb-4">How GigPay works</h3>
              {[
                { icon: Shield, color: 'text-brand-500 bg-brand-500/10', title: 'Client locks USDC', desc: 'Bounty goes into Stellar escrow. Cryptographically guaranteed.' },
                { icon: Briefcase, color: 'text-blue-400 bg-blue-500/10', title: 'Freelancer claims & works', desc: 'Pick a task, complete it, submit a link or notes.' },
                { icon: Zap, color: 'text-stellar bg-stellar/10', title: 'AI agent verifies', desc: 'Oxlo AI reviews the work against requirements impartially.' },
                { icon: CheckCircle, color: 'text-brand-500 bg-brand-500/10', title: 'Instant USDC payout', desc: 'Approved? Stellar sends USDC to your wallet in seconds.' },
              ].map((s, i) => (
                <div key={i} className="flex gap-3 mb-4 last:mb-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${s.color}`}>
                    <s.icon size={15} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{s.title}</p>
                    <p className="text-xs text-muted leading-relaxed mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Live payment feed */}
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white">Live Payouts</h3>
                <div className="flex items-center gap-1.5 text-xs text-brand-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse-slow" />
                  Stellar
                </div>
              </div>
              {payments.length === 0 ? (
                <div className="text-center py-6 text-muted text-xs">
                  <Activity size={20} className="mx-auto mb-2 opacity-40" />
                  No payouts yet — complete a task!
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.slice(0,5).map((p, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                          <CheckCircle size={13} className="text-brand-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-white truncate">{p.taskTitle}</p>
                          <a href={p.explorerUrl} target="_blank" rel="noopener noreferrer"
                            className="text-xs font-mono text-muted hover:text-brand-500 transition-colors flex items-center gap-0.5">
                            {p.txHash?.slice(0,12)}… <ExternalLink size={9} />
                          </a>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-brand-500 flex-shrink-0 ml-2">+${p.amount}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Escrow wallet */}
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Wallet size={14} className="text-muted" />
                <h3 className="font-bold text-white text-sm">Platform Escrow</h3>
              </div>
              <p className="text-xs font-mono text-muted break-all">
                {process.env.NEXT_PUBLIC_PLATFORM_WALLET || stats.escrowWallet?.address || 'Loading…'}
              </p>
              {stats.escrowWallet && (
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <div className="bg-surface rounded-lg p-2 text-center">
                    <p className="text-xs text-muted">XLM</p>
                    <p className="text-sm font-semibold text-white">{stats.escrowWallet.xlm}</p>
                  </div>
                  <div className="bg-surface rounded-lg p-2 text-center">
                    <p className="text-xs text-muted">USDC</p>
                    <p className="text-sm font-semibold text-brand-500">{stats.escrowWallet.usdc}</p>
                  </div>
                </div>
              )}
              <a href={`${EXPERT}/account/${stats.escrowWallet?.address}`} target="_blank" rel="noopener noreferrer"
                className="mt-3 flex items-center gap-1 text-xs text-muted hover:text-brand-500 transition-colors">
                View on Stellar Expert <ExternalLink size={10} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {selected && <TaskModal task={selected} onClose={() => setSelected(null)} onRefresh={refreshSelected} />}
      {showPost && <PostTaskModal onClose={() => setShowPost(false)} onRefresh={fetchAll} />}
    </div>
  );
}
