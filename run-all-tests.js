const { execSync } = require('child_process');

const suites = [
  'test-phase1.js',
  'test-phase2.js',
  'test-phase3.js',
  'test-phase4.js',
  'test-phase5.js',
  'test-phase6.js',
  'test-phase7.js',
  'test-phase8.js',
  'test-phase9.js',
  'test-phase10.js',
  'test-agent-chat.js',
];

console.log('🚀 EXECUTING COMPLETE 10-PHASE AUTOMATED REGRESSION SUITE\n');

for (const suite of suites) {
  console.log(`\n======================================================`);
  console.log(`▶ SEEDING & RUNNING: ${suite}`);
  console.log(`======================================================`);
  execSync('npm run seed', { stdio: 'inherit' });
  execSync(`node ${suite}`, { stdio: 'inherit' });
}

console.log('\n======================================================');
console.log('🎉 ALL 10 TEST SUITES EXECUTED AND PASSED 100%');
console.log('======================================================\n');
