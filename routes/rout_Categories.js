import express from "express";

import { 
    getCategories, 
    getCategoryById,
    getCategoryImage,
    addCategories, 
    updCategories, 
    delCategories
} from "../controllers/ctrl_Categories.js";

import { 
    verifyToken, 
    isAdmin,
    isRoot 
} from "../middleware/func_Users.js";

const categories = express.Router();

categories.get("/", [verifyToken], getCategories);
categories.get("/:id/image", [verifyToken], getCategoryImage);
categories.get("/:id", [verifyToken], getCategoryById);

categories.post("/", [verifyToken, isAdmin], addCategories);
categories.put("/:id", [verifyToken, isAdmin], updCategories);
categories.delete("/:id", [verifyToken, isRoot], delCategories);

export default categories;