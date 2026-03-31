const { runAutonomousAgent } = require('./lib/10-dynamic-tool-calling/agent_orchestrator');
const { KnowledgeStore } = require('./lib/03-rag-setup/knowledge_store');

/**
 * Entry point for the Automated Feature Presentation Agent.
 */
async function main() {
    console.log('--- Initiating Presentation Agent ---');
    
    // 1. Initialize RAG Context (Mocking standards ingestion)
    const store = new KnowledgeStore();
    await store.seedIndex([
        "Ciklum Core Standard: Ensure robust error logging is present in all API endpoints.",
        "Ciklum Presentation Template: All decks must have an 'Impact' slide and a 'Future Readiness' slide.",
        "Ciklum Core Standard: Keep cyclomatic complexity under 10. Avoid messy nested loops."
    ]);
    
    // Retrieve context for the general prompt constraint
    const topStandards = await store.queryRelevance('coding standards and templates', 2);
    const ragContext = topStandards.map(s => s.content).join('\n');

    // 2. Dynamic Input (Branch name can be passed as a command-line argument)
    const branchName = process.argv[2] || 'main'; // Default to main if not provided
    console.log(`\nTargeting Branch: ${branchName}`);

    const userRequest = {
        repoUrlOrPath: '..', // Look up to find the Git Repo root
        featureBranch: branchName,
        context: 'We introduced basic LLM evaluation and dynamic tool calling.'
    };

    console.log(`\nStarting Job for branch: ${userRequest.featureBranch}`);

    try {
        // 3. Trigger the Autonomous Loop
        // The agent will autonomously fetch code diffs, reason, reflect, get judged, and output slides.
        const slidesUrl = await runAutonomousAgent(userRequest, ragContext);
        
        if (slidesUrl) {
            console.log('\n=============================================');
            console.log('🎉 PRESENTATION SUCCESSFULLY GENERATED 🎉');
            console.log(`Link: ${slidesUrl}`);
            console.log('=============================================');
        } else {
            console.log('\nAgent completed processing, but no slides were generated.');
        }

    } catch (error) {
        console.error('\n[FATAL ERROR] Agent Execution Stopped:', error.message);
        console.log('\nEnsure you have configured res/credentials.json if the error relates to Google API Auth.');
    }
}

main();
