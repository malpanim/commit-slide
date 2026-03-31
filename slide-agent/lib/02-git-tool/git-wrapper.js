const simpleGit = require('simple-git');
const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * Helper to determine if a string is a remote Git URL
 */
function isRemoteUrl(url) {
    return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('git@');
}

/**
 * Custom Git tool for retrieving diffs and commit messages.
 * ADR 001: Provides granular access to branch and code differences.
 * 
 * @param {string} repoUrlOrPath - Local path or remote Git URL.
 * @param {string} featureBranch - The feature branch to compare.
 * @param {string} baseBranch - The base branch (default: main).
 * @param {object} options - Options object, e.g., { token: '...' } for auth.
 */
async function getBranchDiff(repoUrlOrPath, featureBranch, baseBranch = 'main', options = {}) {
    let targetPath = repoUrlOrPath;
    let isTemp = false;

    // Remote Check flow as per 02-git-tool.mmd
    if (isRemoteUrl(repoUrlOrPath)) {
        // Handle explicit Git credentials if provided (HTTP/HTTPS only for token insertion)
        let cloneUrl = repoUrlOrPath;
        if (options.token && cloneUrl.startsWith('https://')) {
            const cloneUrlObj = new URL(cloneUrl);
            cloneUrlObj.username = 'x-access-token';
            cloneUrlObj.password = options.token;
            cloneUrl = cloneUrlObj.toString();
        }

        // Create temporary directory for cloning
        targetPath = fs.mkdtempSync(path.join(os.tmpdir(), 'git-repo-'));
        isTemp = true;
        const git = simpleGit();
        
        try {
            await git.clone(cloneUrl, targetPath);
        } catch (e) {
            fs.rmSync(targetPath, { recursive: true, force: true });
            throw new Error(`Failed to clone remote repository: ${e.message}`);
        }
    } else {
        // Pre-flight check for local repos
        if (!fs.existsSync(targetPath)) {
            throw new Error(`Local repository path does not exist: ${targetPath}`);
        }
    }

    const gitInstance = simpleGit(targetPath);
    try {
        // Ensure remote metadata is updated if we are local, and fetch latest
        if (!isTemp) {
            await gitInstance.fetch();
        }
        
        // Extract diff statistics (changed files, insertions, deletions)
        const diffSummary = await gitInstance.diffSummary([`${baseBranch}..${featureBranch}`]);
        
        // Extract full diff content for deep analysis
        const fullDiff = await gitInstance.diff([`${baseBranch}..${featureBranch}`]);
        
        // Retrieve commit history on the feature branch that isn't in base
        const logs = await gitInstance.log({ from: baseBranch, to: featureBranch });

        const result = {
            sourceBranch: baseBranch,
            targetBranch: featureBranch,
            stats: {
                changedFiles: diffSummary.files.length,
                insertions: diffSummary.insertions,
                deletions: diffSummary.deletions,
            },
            files: diffSummary.files.map(f => ({
                path: f.file,
                changes: f.changes,
                insertions: f.insertions,
                deletions: f.deletions,
            })),
            fullDiff,
            commits: logs.all.map(c => ({
                hash: c.hash,
                date: c.date,
                message: c.message,
                author: c.author_name
            }))
        };

        return result;
    } catch (error) {
        throw new Error(`Git Analysis Failed for branch ${featureBranch}: ${error.message}`);
    } finally {
        // Cleanup temp directory if we cloned
        if (isTemp) {
            fs.rmSync(targetPath, { recursive: true, force: true });
        }
    }
}

/**
 * Retrieves the current active branch name for a local repository.
 */
async function getCurrentBranchName(localPath = '.') {
    try {
        const git = simpleGit(localPath);
        const branchSummary = await git.branchLocal();
        return branchSummary.current;
    } catch (e) {
        return 'main'; // Fallback to main
    }
}

module.exports = {
  getBranchDiff,
  isRemoteUrl,
  getCurrentBranchName
};
