import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaSqlite } from 'prisma-adapter-sqlite';
import 'dotenv/config';

async function main() {
  const adapter = new PrismaSqlite({ url: 'file:./dev.db' });
  const prisma = new PrismaClient({ adapter });

  console.log('Удаляем старые ответы и заявки...');

  // Удаляем ответы (они привязаны к заявкам)
  await prisma.quizAnswer.deleteMany();
  
  // Удаляем сами заявки
  await prisma.lead.deleteMany();

  console.log('✅ База очищена от старых заявок (админ остался на месте)');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});