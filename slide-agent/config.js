const isProd = process.env.NODE_ENV === 'production';

module.exports = {
    isProd,
    models: {
        // Use basic models for debugging/development, high-end PROD models for release
        reasoning: isProd ? 'gemini-1.5-pro' : 'gemini-3.1-flash-lite-preview',
        embedding: isProd ? 'text-embedding-004' : 'gemini-embedding-001'
    }
};
