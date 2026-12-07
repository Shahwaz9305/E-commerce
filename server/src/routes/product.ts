import {Router} from "express";
import {createProduct,deleteProduct,getProduct, listProducts, updateProduct} from "../controllers/product.controller"
import {requireAdmin} from "../middleware/requireAdmin";
import {authenticate} from "../middleware/authenticate";
const router = Router();

router.get("/:id",getProduct);
router.post("/",authenticate,requireAdmin,createProduct);
router.put("/:id", authenticate, requireAdmin, updateProduct);
router.delete("/:id", authenticate, requireAdmin, deleteProduct);
router.get("/", listProducts);
export default router;