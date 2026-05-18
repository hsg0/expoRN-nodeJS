import { searchMedicationsByVector } from "../services/medicationVectorSearchService.js";

export const semanticMedicationSearchController = async (req, res) => {
  try {
    console.log("POST /api/medications/semantic-search called");
    console.log("Request body:", req.body);

    const { query, limit = 10 } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const results = await searchMedicationsByVector({
      query,
      limit,
    });

    return res.status(200).json({
      success: true,
      query,
      count: results.length,
      results,
    });
  } catch (error) {
    console.error("Semantic medication search failed:", error);

    return res.status(500).json({
      success: false,
      message: "Semantic medication search failed",
      error: error.message,
    });
  }
};
