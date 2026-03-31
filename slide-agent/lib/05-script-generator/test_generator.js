const { generateScript } = require('./generator');

async function testGenerator() {
    console.log('--- Task 05 Script Generator Test ---');
    console.log('Generating script via Gemini...');
    
    const mockFeature = 'Adds input validation and Git diff wrapper for the Agent presentation project.';
    
    // A mock git diff showcasing some basic changes
    const mockDiff = `
diff --git a/git-wrapper.js b/git-wrapper.js
index e69de29..d95f3ad 100644
--- a/git-wrapper.js
+++ b/git-wrapper.js
@@ -0,0 +1,5 @@
+console.log('Git tool initial logic');
+function fetchDiff() {
+    // fetch logical diffs 
+    return true;
+}
    `.trim();

    const mockRag = `
Internal Standard: Scripts should be modular and avoid console.log in production.
Template: Title -> Problem -> Impact -> Technical Details.
    `.trim();

    try {
        const scriptJSON = await generateScript(mockFeature, mockDiff, mockRag);
        console.log('\n--- Generation Success ---');
        console.log(JSON.stringify(scriptJSON, null, 2));
    } catch (e) {
        console.error('\n--- Generation Failed ---');
        console.error(e.message);
    }
}

testGenerator();
