// server/routes/outreachRoutes.js

import express from "express";
import rateLimit from "express-rate-limit";
import { discoverJobsAndHR, generateDraft, sendEmail, searchHRContact } from "../controllers/outreachController.js";

const router = express.Router();

// Define Rate Limiters
const emailSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 10, // Limit each IP to 10 email sends per window
  message: { error: "Too many emails sent from this IP. Please wait 15 minutes." },
  standardHeaders: true, 
  legacyHeaders: false,
});

const draftGenerationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 20, // Limit each IP to 20 AI draft generations per window (saves AI tokens)
  message: { error: "Too many AI drafts generated. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Routes
router.post("/discover", discoverJobsAndHR);
router.post("/generate-draft", draftGenerationLimiter, generateDraft); // Applied Limiter
router.post("/send", emailSendLimiter, sendEmail);                     // Applied Limiter
router.post("/search", searchHRContact);

export default router;