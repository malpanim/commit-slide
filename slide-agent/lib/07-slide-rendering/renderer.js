const { google } = require('googleapis');

/**
 * Generate a new Google Slides presentation based on structured JSON script data.
 * Task: 07-slide-rendering.mmd
 * 
 * @param {Object} authClient - Authenticated Google OAuth client
 * @param {Object} scriptData - Output from the Gemini script generator
 * @returns {Promise<string>} - The URL of the resulting presentation
 */
async function renderPresentation(authClient, scriptData, branchName = 'Unknown') {
    const slides = google.slides({ version: 'v1', auth: authClient });
    console.log("[RENDERER] Authentication identity confirmed. Preparing slide deck creation...");

    // 1. Create a blank new presentation with the theme title
    let presentation;
    try {
        const presentationTitle = `[${branchName}] ${scriptData.theme || 'Automated Feature Presentation'}`;
        presentation = await slides.presentations.create({
            requestBody: {
                title: presentationTitle,
            },
        });
    } catch (err) {
        throw new Error(`Failed to create presentation: ${err.message}`);
    }

    const presentationId = presentation.data.presentationId;
    const requests = [];

    // 2. Identify the default slide created by Google and remove it
    // Note: slides.create always includes one default slide.
    if (presentation.data.slides && presentation.data.slides.length > 0) {
        const defaultSlideId = presentation.data.slides[0].objectId;
        requests.push({
            deleteObject: { objectId: defaultSlideId }
        });
    }

    // Helper to add 'pizzazz' emojis
    const getEmoji = (title) => {
        const lower = title.toLowerCase();
        if (lower.includes('feature') || lower.includes('new')) return '🚀';
        if (lower.includes('bug') || lower.includes('fix')) return '🐛';
        if (lower.includes('performance') || lower.includes('speed')) return '⚡';
        if (lower.includes('code') || lower.includes('logic')) return '💻';
        if (lower.includes('test')) return '🧪';
        if (lower.includes('refactor')) return '♻️';
        return '🔹';
    };

    // DRY Helper to construct identical layout requests
    const createStandardSlide = (slideId, titleText, bodyText, isBulleted = true) => {
        const titlePageId = `title_bg_${slideId}`;
        const bodyId = `body_${slideId}`;
        
        const shapeRequests = [
            { createSlide: { objectId: slideId, slideLayoutReference: { predefinedLayout: 'BLANK' } } },
            // Header
            {
                createShape: {
                    objectId: titlePageId,
                    shapeType: 'RECTANGLE',
                    elementProperties: {
                        pageObjectId: slideId,
                        size: { height: { magnitude: 60, unit: 'PT' }, width: { magnitude: 720, unit: 'PT' } },
                        transform: { scaleX: 1, scaleY: 1, translateX: 0, translateY: 0, unit: 'PT' }
                    }
                }
            },
            {
                updateShapeProperties: {
                    objectId: titlePageId,
                    shapeProperties: {
                        shapeBackgroundFill: { solidFill: { color: { rgbColor: { blue: 0.4, green: 0.1, red: 0.1 } } } },
                        outline: { propertyState: 'NOT_RENDERED' }
                    },
                    fields: 'shapeBackgroundFill,outline'
                }
            },
            // Body Box
            {
                createShape: {
                    objectId: bodyId,
                    shapeType: 'TEXT_BOX',
                    elementProperties: {
                        pageObjectId: slideId,
                        size: { height: { magnitude: 300, unit: 'PT' }, width: { magnitude: 600, unit: 'PT' } },
                        transform: { scaleX: 1, scaleY: 1, translateX: 50, translateY: 110, unit: 'PT' }
                    }
                }
            }
        ];

        const textRequests = [
            { insertText: { objectId: titlePageId, text: titleText, insertionIndex: 0 } },
            {
                updateTextStyle: {
                    objectId: titlePageId,
                    style: {
                        fontSize: { magnitude: 24, unit: 'PT' }, bold: true,
                        foregroundColor: { opaqueColor: { rgbColor: { red: 1, green: 1, blue: 1 } } }
                    },
                    fields: 'fontSize,bold,foregroundColor'
                }
            },
            {
                updateParagraphStyle: {
                    objectId: titlePageId,
                    style: { alignment: 'START', lineSpacing: 1.15, indentStart: { magnitude: 50, unit: 'PT' } },
                    fields: 'alignment,lineSpacing,indentStart'
                }
            },
            { insertText: { objectId: bodyId, text: bodyText, insertionIndex: 0 } },
            {
                updateTextStyle: {
                    objectId: bodyId,
                    style: { 
                        fontSize: { magnitude: isBulleted ? 14 : 16, unit: 'PT' }, 
                        foregroundColor: { opaqueColor: { rgbColor: { red: 0.2, green: 0.2, blue: 0.2 } } }
                    },
                    fields: 'fontSize,foregroundColor'
                }
            },
            {
                updateParagraphStyle: {
                    objectId: bodyId,
                    style: isBulleted ? {
                        lineSpacing: 150, spaceAbove: { magnitude: 10, unit: 'PT' }, spaceBelow: { magnitude: 15, unit: 'PT' },
                        indentFirstLine: { magnitude: 0, unit: 'PT' }, indentStart: { magnitude: 36, unit: 'PT' }
                    } : { lineSpacing: 150, alignment: 'START' },
                    fields: isBulleted 
                        ? 'lineSpacing,spaceAbove,spaceBelow,indentFirstLine,indentStart' 
                        : 'lineSpacing,alignment'
                }
            }
        ];

        return [...shapeRequests, ...textRequests];
    };

    // 3. Map feature sections to slide requests
    scriptData.sections.forEach((section, index) => {
        const slideId = `slide_${index}_${Math.random().toString(36).substring(7)}`;
        const emoji = getEmoji(section.title);
        const titleText = `${emoji} ${section.title}`;
        const bodyText = section.talkingPoints.map(p => `${p.icon || '🔹'} ${p.text}`).join('\n');
        
        requests.push(...createStandardSlide(slideId, titleText, bodyText, true));
    });

    // 4. Map summary to final slide
    if (scriptData.summary) {
        const slideId = `summary_${Math.random().toString(36).substring(7)}`;
        requests.push(...createStandardSlide(slideId, '🏁 FINAL SUMMARY', scriptData.summary, false));
    }

    // 4. Execute the batch slide generation
    if (requests.length > 0) {
        try {
            // Batch 1: Create all slides first
            console.log(`Executing batch slide creation (${scriptData.sections.length} slides)...`);
            await slides.presentations.batchUpdate({
                presentationId,
                requestBody: {
                    requests: requests.filter(req => req.createSlide)
                }
            });

            // Batch 2: Insert text into the newly created slides
            console.log("Populating slides with text script...");
            await slides.presentations.batchUpdate({
                presentationId,
                requestBody: {
                    requests: requests.filter(req => !req.createSlide)
                }
            });

            console.log("Presentation mapped and populated successfully.");
        } catch (err) {
            console.error("[SLIDE ERROR]", err.message);
            throw new Error(`Failed to populate slide contents: ${err.message}`);
        }
    }

    // 5. Return accessible link
    return `https://docs.google.com/presentation/d/${presentationId}/edit`;
}

module.exports = {
    renderPresentation
};
