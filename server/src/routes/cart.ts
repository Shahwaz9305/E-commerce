import { Router } from "express";
import { getCart, addItem, updateItem, removeItem, clearCart } from "../controllers/cart.controller";
import { authenticate } from "../middleware/authenticate";

const router = Router();
router.use(authenticate);

router.get("/", getCart);
router.post("/items", addItem);
router.patch("/items/:productId", updateItem);
router.delete("/items/:productId", removeItem);
router.delete("/", clearCart);

export default router;