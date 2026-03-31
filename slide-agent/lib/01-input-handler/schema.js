const { z } = require('zod');

/**
 * Standard input schema for the automated presentation agent.
 * ADR 004: Context will be provided manually alongside Git repository info.
 */
const InputSchema = z.object({
  gitUrl: z.string().url('A valid Git repository URL is required.'),
  featureBranch: z.string().min(1, 'A feature branch name is required.'),
  manualContext: z.object({
    featureRequirements: z.string().optional(),
    jiraDescription: z.string().optional(),
    prContext: z.string().optional(),
  }).optional(),
});

function validateInput(input) {
  return InputSchema.safeParse(input);
}

module.exports = {
  InputSchema,
  validateInput,
};
