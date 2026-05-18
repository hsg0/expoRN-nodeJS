import express from "express";
import { semanticMedicationSearchController } from "../controllers/medicationController.js";

const medicationRouter = express.Router();

medicationRouter.post(
  "/semantic-search",
  semanticMedicationSearchController
);

export default medicationRouter;
