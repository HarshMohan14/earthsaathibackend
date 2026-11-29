/*
  Create an admin account or reset a password from the command line:
    npm run create-admin
*/
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { loadStore, getDb, save, newId, now } from '../src/store.js';
import { seed } from '../src/seed.js';
import { hashPassword, passwordProblem } from '../src/auth.js';

loadStore(seed);
const rl = readline.createInterface({ input, output });
const email = (await rl.question('Admin email: ')).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('Invalid email.');
  process.exit(1);
}
const name = (await rl.question('Name (optional): ')).trim();
const pw = await rl.question('Password (min 12 chars, letters + numbers): ');
rl.close();
const problem = passwordProblem(pw);
if (problem) {
  console.error(problem);
  process.exit(1);
}
const db = getDb();
const existing = db.users.find((u) => u.email === email);
if (existing) {
  existing.passwordHash = await hashPassword(pw);
  console.log(`🔑 Password reset for ${email}`);
} else {
  db.users.push({ id: newId(), email, name: name || email, passwordHash: await hashPassword(pw), createdAt: now() });
  console.log(`👤 Admin ${email} created`);
}
save();
process.exit(0);
