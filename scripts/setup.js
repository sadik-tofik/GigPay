#!/usr/bin/env node
/**
 * GigPay — Wallet Setup
 * Run from project root: node scripts/setup.js
 */

import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// The actual setup logic — runs inside server/ where stellar-sdk is installed
const setupCode = `
import { Keypair, Networks, TransactionBuilder, Operation, Asset, BASE_FEE } from '@stellar/stellar-sdk';
import { Horizon } from '@stellar/stellar-sdk';
import fs from 'fs';
import path from 'path';

const HORIZON  = 'https://horizon-testnet.stellar.org';
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const server = new Horizon.Server(HORIZON);
const root = path.resolve('${root.replace(/\\/g, '/')}');

async function fund(pub) {
  console.log('  Funding via Friendbot...');
  const res = await fetch('https://friendbot.stellar.org?addr=' + pub);
  if (!res.ok) throw new Error('Friendbot error: ' + await res.text());
  console.log('  10,000 XLM deposited');
}

async function trustline(kp) {
  console.log('  Setting USDC trustline...');
  const acc = await server.loadAccount(kp.publicKey());
  const tx  = new TransactionBuilder(acc, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.changeTrust({ asset: new Asset('USDC', USDC_ISSUER) }))
    .setTimeout(30).build();
  tx.sign(kp);
  await server.submitTransaction(tx);
  console.log('  USDC trustline set');
}

console.log('\\nGigPay Wallet Setup\\n' + '-'.repeat(40));
const platform = Keypair.random();
console.log('\\nPlatform wallet:');
console.log('  Public : ' + platform.publicKey());
console.log('  Secret : ' + platform.secret());

await fund(platform.publicKey());
await new Promise(r => setTimeout(r, 3000));

try { await trustline(platform); } catch(e) { console.log('  Trustline note:', e.message); }

const envPath = path.join(root, '.env');
let env = fs.existsSync(envPath)
  ? fs.readFileSync(envPath, 'utf8')
  : fs.readFileSync(path.join(root, '.env.example'), 'utf8');

const set = (k, v) => {
  const re = new RegExp('^' + k + '=.*$', 'm');
  env = re.test(env) ? env.replace(re, k + '=' + v) : env + '\\n' + k + '=' + v;
};
set('PLATFORM_SECRET_KEY', platform.secret());
set('PLATFORM_PUBLIC_KEY',  platform.publicKey());
fs.writeFileSync(envPath, env);

    console.log('\\n.env updated');
    console.log('\\nNext steps:');
    console.log('  1. Add ANTHROPIC_API_KEY to .env');
    console.log('  2. Get testnet USDC: https://xlm402.com');
    console.log('  3. pnpm dev');
    console.log('\\nhttps://stellar.expert/explorer/testnet/account/' + platform.publicKey() + '\\n');
`;

// Write a temp file inside server/ and run it there
const tmpFile = path.join(root, 'server', '__setup_tmp.mjs');
fs.writeFileSync(tmpFile, setupCode);

try {
  execSync(`node "${tmpFile}"`, {
    cwd: path.join(root, 'server'),
    stdio: 'inherit',
  });

  // After the sub-process updates the root .env, sync it to packages
  const envPath = path.join(root, '.env');
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    ['server', 'frontend'].forEach(pkg => {
      const pkgEnv = path.join(root, pkg, '.env');
      fs.writeFileSync(pkgEnv, env);
      console.log(`  ${pkg}/.env synced`);
    });
  }
} finally {
  fs.unlinkSync(tmpFile);
}
