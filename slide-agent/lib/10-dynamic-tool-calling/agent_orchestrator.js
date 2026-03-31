const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');
const { getBranchDiff } = require('../02-git-tool/git-wrapper');
const { authorize } = require('../06-slides-auth/auth');
const { renderPresentation } = require('../07-slide-rendering/renderer');
const { SYSTEM_PROMPT } = require('../04-reasoning-prompts/prompts');
const { evaluateScript } = require('../11-llm-evaluator/judge');
const config = require('../../config');

/**
 * Autonomous Agent Orchestrator using Gemini Function Calling.
 * Task: 10-dynamic-tool-calling.mmd
 */
async function runAutonomousAgent(userInput, ragContext) {
    const tokenPath = path.join(__dirname, '../../res/token');
    const token = fs.readFileSync(tokenPath, 'utf8').trim();
    const genAI = new GoogleGenerativeAI(token);

    // Define tools for the LLM
    const tools = [
        {
            functionDeclarations: [
                {
                    name: "getBranchDiff",
                    description: "Retrieve Git diffs and commit history for a specific feature branch to analyze changes.",
                    parameters: {
                        type: "OBJECT",
                        properties: {
                            repoUrlOrPath: { type: "STRING", description: "Local filesystem path or remote Git Repo URL." },
                            featureBranch: { type: "STRING", description: "The name of the feature branch to analyze." },
                            baseBranch: { type: "STRING", description: "The base branch to compare against (default: main)." }
                        },
                        required: ["repoUrlOrPath", "featureBranch"]
                    }
                },
                {
                    name: "renderPresentation",
                    description: "Finalize the process by creating a Google Slides presentation from the analyzed feature data.",
                    parameters: {
                        type: "OBJECT",
                        properties: {
                            scriptData: {
                                type: "OBJECT",
                                description: "The structured presentation content (JSON).",
                                properties: {
                                    theme: { type: "STRING" },
                                    sections: {
                                        type: "ARRAY",
                                        items: {
                                            type: "OBJECT",
                                            properties: {
                                                title: { type: "STRING" },
                                                talkingPoints: { 
                                                    type: "ARRAY", 
                                                    items: { 
                                                        type: "OBJECT",
                                                        properties: {
                                                            icon: { type: "STRING", description: "A single relevant emoji (e.g. 🛠️, ✅, ⚠️)." },
                                                            text: { type: "STRING", description: "The content of the bullet point." }
                                                        }
                                                    } 
                                                }
                                            }
                                        }
                                    },
                                    summary: { type: "STRING" }
                                }
                            }
                        },
                        required: ["scriptData"]
                    }
                }
            ]
        }
    ];

    const model = genAI.getGenerativeModel({
        model: config.models.reasoning,
        tools: tools,
        systemInstruction: SYSTEM_PROMPT + "\nUse a relevant emoji for every bullet point icon autonomously."
    });

    const chat = model.startChat();
    let message = `Start the feature presentation process for the following request: ${JSON.stringify(userInput)}`;
    
    console.log("Agent initiated autonomous loop with Iconographic Schema...");

    let finished = false;
    let finalUrl = null;
    let cachedDiffContext = null;
    let attempts = 0;
    const MAX_RETRIES = 3;

    while (!finished) {
        if (attempts >= MAX_RETRIES) {
            console.error(`[FATAL ERROR] Agent reached maximum autonomous attempts (${MAX_RETRIES}). Aborting.`);
            throw new Error('Maximum retries exceeded');
        }
        attempts++;

        const result = await chat.sendMessage(message);
        const response = result.response;
        const calls = response.functionCalls();

        if (calls) {
            let toolResponses = [];
            for (const call of calls) {
                console.log(`Agent autonomously called tool: ${call.name} (Attempt ${attempts}/${MAX_RETRIES})`);
                
                if (call.name === "getBranchDiff") {
                    const data = await getBranchDiff(call.args.repoUrlOrPath, call.args.featureBranch, call.args.baseBranch);
                    cachedDiffContext = JSON.stringify(data);
                    toolResponses.push({
                        functionResponse: {
                            name: call.name,
                            response: data
                        }
                    });
                } else if (call.name === "renderPresentation") {
                    // Task: Immediate Local Archiving (Even before Judge evaluation)
                    const historyDir = path.join(__dirname, '../../history');
                    if (!fs.existsSync(historyDir)) fs.mkdirSync(historyDir);
                    const draftPath = path.join(historyDir, 'draft_script.json');
                    fs.writeFileSync(draftPath, JSON.stringify(call.args.scriptData, null, 2));
                    console.log(`[ARCHIVE] Raw script draft saved to: ${draftPath}`);

                    // Task: Markdown Archiving (for external renderers like Slides.com)
                    let markdownContent = `# ${call.args.scriptData.theme || 'Feature Presentation'}\n\n---\n\n`;
                    call.args.scriptData.sections.forEach(section => {
                        markdownContent += `## ${section.title}\n\n`;
                        section.talkingPoints.forEach(point => markdownContent += `${point.icon || '•'} ${point.text}\n`);
                        markdownContent += `\n---\n\n`;
                    });
                    if (call.args.scriptData.summary) {
                        markdownContent += `## Summary\n\n${call.args.scriptData.summary}`;
                    }

                    const markdownPath = path.join(historyDir, 'presentation.md');
                    fs.writeFileSync(markdownPath, markdownContent);
                    console.log(`[ARCHIVE] Markdown presentation saved to: ${markdownPath}`);

                    // Apply Task 11: LLM-as-a-Judge Evaluation Gate
                    const evaluation = await evaluateScript(call.args.scriptData, JSON.stringify(userInput), cachedDiffContext || 'N/A', ragContext);
                    
                    if (evaluation.status !== 'APPROVED') {
                         console.warn(`[EVALUATION REJECTED] Score: ${evaluation.cumulative_score}/10. Returning feedback to agent for correction...`);
                         toolResponses.push({
                            functionResponse: {
                                name: call.name,
                                response: { error: "JUDGE_REJECTED", reason: evaluation.reasoning, score: evaluation.cumulative_score }
                            }
                        });
                    } else {
                        console.log(`[EVALUATION APPROVED] Score: ${evaluation.cumulative_score}/10. Saving final script...`);
                        
                        const scriptPath = path.join(historyDir, 'last_script.json');
                        fs.writeFileSync(scriptPath, JSON.stringify(call.args.scriptData, null, 2));
                        console.log(`[ARCHIVE] Approved version saved to: ${scriptPath}`);

                        console.log(`Rendering slides for branch: ${userInput.featureBranch}...`);
                        const auth = await authorize();
                        const url = await renderPresentation(auth, call.args.scriptData, userInput.featureBranch);
                        toolResponses.push({
                            functionResponse: {
                                name: call.name,
                                response: { url }
                            }
                        });
                        finalUrl = url;
                        finished = true;
                    }
                }
            }
            
            // Send tool results back to the agent if not finished
            if (!finished) {
                message = toolResponses;
            }
        } else {
            console.log("Agent generated text instead of calling a tool:", response.text());
            finished = true;
        }
    }

    return finalUrl;
}

module.exports = {
    runAutonomousAgent
};

