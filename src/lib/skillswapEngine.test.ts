import { runBusinessRuleVerificationSuite } from './verificationSuite';

const results = runBusinessRuleVerificationSuite();
let failed = 0;

console.log('\nSkillSwap Automated Business-Logic Verification Suite\n');
for (const r of results) {
  const icon = r.passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${r.id}: ${r.name}`);
  console.log(`       ${r.detail}`);
  if (!r.passed) failed += 1;
}

console.log(`\nSummary: ${results.length - failed}/${results.length} tests passed.\n`);
if (failed > 0) {
  process.exit(1);
}
