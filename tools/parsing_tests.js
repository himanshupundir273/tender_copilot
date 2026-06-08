const fs = require('fs');
const path = require('path');
const { extractRequirementsFromText } = require('../src/lib/pdf-parser');

const samplesDir = path.join(__dirname, 'samples');
const samples = fs.readdirSync(samplesDir).filter(f=>f.endsWith('.txt'));
let passed = 0;
let total = samples.length;
console.log('Running parsing tests:', total, 'samples');
for(const s of samples){
  const content = fs.readFileSync(path.join(samplesDir,s),'utf8');
  const parsed = extractRequirementsFromText(content);
  console.log('----', s, '----');
  console.log('submissionDeadline:', parsed.submissionDeadline);
  console.log('emdPbg:', parsed.emdPbg);
  console.log('turnoverRequirement:', parsed.turnoverRequirement);
  console.log('experienceRequirement:', parsed.experienceRequirement);
  console.log('certifications:', parsed.certifications);
  // naive pass if any field found
  const ok = parsed.submissionDeadline || parsed.emdPbg || parsed.turnoverRequirement || parsed.experienceRequirement || (parsed.certifications && parsed.certifications.length);
  if (ok) { passed++; console.log('PASS'); } else { console.log('FAIL'); }
}
console.log('Passed', passed, 'of', total);
process.exit(passed===total?0:2);
