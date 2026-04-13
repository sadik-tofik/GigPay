#!/usr/bin/env node
/**
 * GigPay — Wallet Setup
 * Run from project root: node server/setup.mjs
 */
import { Keypair, Networks, TransactionBuilder, Operation, Asset, BASE_FEE } from '@stellar/stellar-sdk';
import { Horizon } from '@stellar/stellar-sdk';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..'); // gigpay/

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const server = new Horizon.Server(HORIZON_URL);

async function fund(pub) {
  console.log('  💧 Requesting XLM from Friendbot...');
  const res = await fetch(`https://friendbot.stellar.org?addr=${pub}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Friendbot failed: ${body}`);
  }
  console.log('  ✅ 10,000 XLM deposited');
}

async function setTrustline(kp) {
  console.log('  🔗 Setting USDC trustline...');
  const acc = await server.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(acc, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.changeTrust({
      asset: new Asset('USDC', USDC_ISSUER),
    }))
    .setTimeout(30)
    .build();
  tx.sign(kp);
  await server.submitTransaction(tx);
  console.log('  ✅ USDC trustline set');
}

function writeEnv(publicKey, secretKey) {
  const envPath = path.join(root, '.env');
  const examplePath = path.join(root, '.env.example');

  let env = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf8')
    : fs.readFileSync(examplePath, 'utf8');

  const set = (k, v) => {
    const re = new RegExp(`^${k}=.*$`, 'm');
    env = re.test(env) ? env.replace(re, `${k}=${v}`) : env + `\n${k}=${v}`;
  };

  set('PLATFORM_PUBLIC_KEY', publicKey);
  set('PLATFORM_SECRET_KEY', secretKey);
  fs.writeFileSync(envPath, env);
}

// ── Main ─────────────────────────────────────────────────────────
console.log('\n🚀 GigPay — Stellar Wallet Setup');
console.log('─'.repeat(50));

const keypair = Keypair.random();

console.log('\n📋 Generated wallet:');
console.log(`   Public : ${keypair.publicKey()}`);
console.log(`   Secret : ${keypair.secret()}`);
console.log('');

await fund(keypair.publicKey());

console.log('  ⏳ Waiting 3s for network...');
await new Promise(r => setTimeout(r, 3000));

try {
  await setTrustline(keypair);
} catch (e) {
  console.log(`  ⚠️  Trustline skipped (${e.message}) — set it manually in Stellar Lab`);
}

writeEnv(keypair.publicKey(), keypair.secret());

console.log('\n✅ Done! .env has been updated.');
console.log('\n📌 Next steps:');
console.log('   1. Open .env → add your ANTHROPIC_API_KEY');
console.log('   2. Get testnet USDC → https://xlm402.com');
console.log('   3. pnpm dev');
console.log(`\n🔗 View wallet: https://stellar.expert/explorer/testnet/account/${keypair.publicKey()}\n`);
