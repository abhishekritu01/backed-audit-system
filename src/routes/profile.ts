import { Router } from "express";
import {
  completeProfile,
  getProfileByEmail,
  getAllProfiles,
} from  "../controller/profile.controller";

const router = Router();

router.post("/complete", completeProfile);
router.get("/", getAllProfiles);   
router.get("/:email", getProfileByEmail);

export default router;