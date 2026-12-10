import bcrypt from 'bcryptjs';
import readline from 'node:readline/promises';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const password = await rl.question('Ingresá la nueva contraseña: ');

if (!password || password.length < 8) {
  console.log('La contraseña debe tener al menos 8 caracteres.');
  rl.close();
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);

console.log('\nNuevo hash generado:\n');
console.log(hash);

rl.close();