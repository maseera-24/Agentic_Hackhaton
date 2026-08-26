import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeMasterSeed } from '../src/lib/seedData';
import mongoose from 'mongoose';

async function runCliSeed() {
  console.log('🚀 Running PLACEMENT AI Master Database Seeder...');
  const summary = await executeMasterSeed();
  console.log('\n============================================================');
  console.log('🎉 PLACEMENT AI SEED COMPLETE — REALISTIC CAMPUS DATA READY');
  console.log('============================================================');
  console.log(`Students Seeded:     ${summary.students}`);
  console.log(`Companies Seeded:    ${summary.companies}`);
  console.log(`Drives Seeded:       ${summary.drives}`);
  console.log(`Panels Seeded:       ${summary.panels} (Panel A UNAVAILABLE for exception demo)`);
  console.log(`Rooms Seeded:        ${summary.rooms}`);
  console.log(`Interviews Seeded:   ${summary.interviews} (8 assigned to Panel A)`);
  console.log('============================================================\n');
  await mongoose.disconnect();
}

runCliSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  });
