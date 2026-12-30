import { Router } from "express";
import { Signup, Login, Logout } from "../Controllers/AuthController";
import { userVerification } from "../Middlewares/AuthMiddleware";

const router = Router();

router.post("/signup", Signup);
router.post("/login", Login);
router.post("/logout", Logout);
router.post("/", userVerification, (req, res) => {
  res.json({ status: true, user: req.user!.username, email: req.user!.email });
});

export default router;
