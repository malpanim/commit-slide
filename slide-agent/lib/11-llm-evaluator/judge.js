const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');
const { JUDGE_PROMPT } = require('../04-reasoning-prompts/prompts');
const config = require('../../config');

/**
 * Independent LLM Evaluator to score and approve scripts.
 * Task: 11-llm-evaluator.mmd
 */
async function evaluateScript(scriptJson, featureDescription, gitDiff, ragContext) {
    const tokenPath = path.join(__dirname, '../../res/token');
    const token = fs.readFileSync(tokenPath, 'utf8').trim();
    const genAI = new GoogleGenerativeAI(token);

    const model = genAI.getGenerativeModel({
        model: config.models.reasoning,
        generationConfig: { responseMimeType: "application/json" }
    });

    const prompt = JUDGE_PROMPT(scriptJson, featureDescription, gitDiff, ragContext);

    console.log("Evaluating script with independent Judge agent...");
    
    try {
        const result = await model.generateContent(prompt);
        const evaluation = JSON.parse(result.response.text());

        console.log(`Evaluation Results:
            Accuracy: ${evaluation.accuracy_score}/10
            Relevance: ${evaluation.relevance_score}/10
            Clarity: ${evaluation.clarity_score}/10
            Cumulative: ${evaluation.cumulative_score}/10
            Status: ${evaluation.status}
        `);

        return evaluation;
    } catch (error) {
        throw new Error(`Independent Evaluation Failed: ${error.message}`);
    }
}

module.exports = {
    evaluateScript
};
