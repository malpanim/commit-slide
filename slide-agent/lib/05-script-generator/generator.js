const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');
const { SYSTEM_PROMPT, USER_PROMPT_TEMPLATE, REFLECTION_PROMPT } = require('../04-reasoning-prompts/prompts');
const config = require('../../config');

/**
 * Generate a structured presentation script using Gemini API with reflection.
 */
async function generateScript(featureDescription, gitDiff, ragContext, maxRetries = 3) {
    const tokenPath = path.join(__dirname, '../../res/token');
    const token = fs.readFileSync(tokenPath, 'utf8').trim();
    if (!token) throw new Error('Gemini API token is empty');

    const genAI = new GoogleGenerativeAI(token);
    const model = genAI.getGenerativeModel({ 
        model: config.models.reasoning,
        systemInstruction: SYSTEM_PROMPT,
        generationConfig: { responseMimeType: "application/json" }
    });

    let currentPrompt = USER_PROMPT_TEMPLATE(featureDescription, gitDiff, ragContext);
    let attempts = 0;

    while (attempts < maxRetries) {
        attempts++;
        console.log(`Generation attempt ${attempts}...`);
        
        try {
            const result = await model.generateContent(currentPrompt);
            const draftJson = JSON.parse(result.response.text());

            // --- Start Reflection Phase ---
            console.log('Reflecting on generated draft...');
            const reflectionPrompt = REFLECTION_PROMPT(draftJson, featureDescription, gitDiff, ragContext);
            const reflectionResult = await model.generateContent(reflectionPrompt);
            const review = JSON.parse(reflectionResult.response.text());

            if (review.status === 'ACCEPT') {
                console.log('Self-review: ACCEPTED. Finalizing script.');
                return draftJson;
            } else {
                console.warn(`Self-review: REJECTED (Reason: ${review.reason}). Retrying...`);
                // Append the rejection reason and suggested corrections to the next prompt
                currentPrompt += `\n\n**PREVIOUS ATTEMPT FEEDBACK**:
Status: ${review.status}
Issue: ${review.reason}
Required Correction: ${review.suggested_corrections}
Please rework the script to address the points above while maintaining the required JSON structure.`;
            }
        } catch (error) {
            console.error(`Attempt ${attempts} failed: ${error.message}`);
            if (attempts === maxRetries) throw error;
        }
    }

    throw new Error('Failed to generate an acceptable script after maximum retries.');
}

module.exports = {
    generateScript
};
