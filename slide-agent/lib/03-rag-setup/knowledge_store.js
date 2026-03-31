const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');
const config = require('../../config');

const tokenPath = path.join(__dirname, '../../res/token');
const token = fs.readFileSync(tokenPath, 'utf8').trim();
const genAI = new GoogleGenerativeAI(token);
const embeddingModel = genAI.getGenerativeModel({ model: config.models.embedding });

/**
 * Enhanced RAG Knowledge Store with Gemini Embeddings and Vector Search.
 * Task: 08-rag-pipeline-upgrade.mmd
 */
class KnowledgeStore {
    constructor() {
        this.index = []; // Flat index storing { id, content, embedding }
    }

    /**
     * Generates a semantic vector for a given text snippet.
     */
    async _getEmbedding(text) {
        try {
            // gemini-embedding-001 requires the prefix
            const result = await embeddingModel.embedContent(text);

            return result.embedding.values;
        } catch (error) {
            console.error('Embedding generation failed:', error.message);
            return null;
        }
    }

    /**
     * Seed the index with semantic vectors.
     */
    async seedIndex(documents) {
        console.log(`Seeding index with ${documents.length} documents...`);
        this.index = await Promise.all(
            documents.map(async (doc) => {
                const embedding = await this._getEmbedding(doc);
                return {
                    id: Math.random().toString(36).substring(7),
                    content: doc,
                    embedding: embedding
                };
            })
        );
        console.log('Index seeding complete.');
    }

    /**
     * Perform Mathematical Similarity Search using Cosine Similarity.
     */
    async queryRelevance(query, topK = 3) {
        const queryVector = await this._getEmbedding(query);
        if (!queryVector) return [];

        const results = this.index.map(item => {
            const similarity = this._cosineSimilarity(queryVector, item.embedding);
            return { ...item, similarity };
        });

        // Filter out items without embeddings and sort by similarity
        return results
            .filter(r => r.similarity !== null)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, topK);
    }

    /**
     * Simple dot product / magnitude calculation for Cosine Similarity.
     */
    _cosineSimilarity(vecA, vecB) {
        if (!vecA || !vecB) return null;
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}

module.exports = {
    KnowledgeStore,
};
