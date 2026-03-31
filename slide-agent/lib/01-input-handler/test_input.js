const { validateInput } = require('./schema.js');

const testCases = [
  {
    name: 'Valid input',
    input: {
      gitUrl: 'https://github.com/ciklum/feature-presentation-agent.git',
      featureBranch: 'feature/agent-task-01',
      manualContext: {
        featureRequirements: 'Implement input schema validation.',
        jiraDescription: 'Story #123-ABC',
        prContext: 'Merge request #45'
      }
    },
    expected: true
  },
  {
    name: 'Invalid Git URL',
    input: {
      gitUrl: 'not-a-url',
      featureBranch: 'main'
    },
    expected: false
  },
  {
    name: 'Missing feature branch',
    input: {
      gitUrl: 'https://github.com/repo.git',
      featureBranch: ''
    },
    expected: false
  }
];

console.log('--- Task 01 Validation Tests ---');
testCases.forEach((tc, idx) => {
  const result = validateInput(tc.input);
  const passed = result.success === tc.expected;
  console.log(`${idx + 1}. [${passed ? 'PASS' : 'FAIL'}] ${tc.name}`);
  if (!result.success && !tc.expected === false) {
    console.error('   Errors:', JSON.stringify(result.error.format(), null, 2));
  }
});
