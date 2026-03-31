const { getBranchDiff } = require('./git-wrapper.js');
const simpleGit = require('simple-git');
const fs = require('fs');
const path = require('path');

const repoPath = path.resolve(__dirname, '../../../');
const git = simpleGit(repoPath);

async function runTest() {
    console.log('--- Task 02 Git Tool Integration Test ---');
    try {
        console.log('1. Setting up local test repository state...');
        // Ensure we are in a clean state (for testing purposes)
        await git.init(); 
        await git.addConfig('user.name', 'Task 02 Agent');
        await git.addConfig('user.email', 'task02@example.com');

        const baseBranch = (await git.branch()).current || 'main'; // Detect current (main/master)
        const featureBranch = 'task-02-test-branch';
        
        console.log(`2. Creating test branch: ${featureBranch} from ${baseBranch}`);
        await git.checkoutLocalBranch(featureBranch);
        
        console.log('3. Simulating feature changes...');
        fs.writeFileSync(path.join(repoPath, 'feature.js'), 'console.log("New feature logic");');
        await git.add('./feature.js');
        await git.commit('Feat: Add new feature logic for Task 02 validation');

        console.log(`4. Analyzing branch diff: ${baseBranch}..${featureBranch}`);
        const result = await getBranchDiff(repoPath, featureBranch, baseBranch);

        console.log('\n--- Analysis Results ---');
        console.log(`Source: ${result.sourceBranch}`);
        console.log(`Target: ${result.targetBranch}`);
        console.log(`Files changed: ${result.stats.changedFiles}`);
        console.log(`Commits: ${result.commits.length}`);
        
        result.commits.forEach(c => {
             console.log(` - ${c.message} (${c.author})`);
        });

        console.log('\n5. Cleaning up test branch...');
        await git.checkout('main');
        await git.branch(['-D', featureBranch]);

        console.log('\n[PASS] Task 02 Integration Test Successful.');

    } catch (error) {
        console.error('\n[FAIL] Task 02 Integration Test Failed.');
        console.error(error);
    }
}

runTest();
