let extractor;

// Load model
const loadModel = async () => {
  if (!extractor) {
    const { pipeline } = await import("@xenova/transformers"); // ✅ FIX
    extractor = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );
  }
};

// Get embedding
const getEmbedding = async (text) => {
  const output = await extractor(text, {
    pooling: "mean",
    normalize: true,
  });
  return output.data;
};

module.exports = { loadModel, getEmbedding };