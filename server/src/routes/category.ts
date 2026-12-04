import {Router} from "express";
import {createCategory,listCategories} from "../controllers/category.controller";
import {requireAdmin}  from "../middleware/requireAdmin";
import {authenticate} from "../middleware/authenticate";
const router = Router();
 router.post("/",authenticate,requireAdmin,createCategory);
 router.get("/",listCategories);

 export default router;