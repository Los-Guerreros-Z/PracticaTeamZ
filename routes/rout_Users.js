import express from "express";

import { 
    signup, 
    signin, 
    signout,
    getUsers,
    updateUser,
    deleteUser
} from "../controllers/ctrl_Users.js";

import { 
    verifyToken,
    verifyRol, 
    verifyDuplicates,
    isRoot
} from "../middleware/func_Users.js";

const users = express.Router();

users.post("/signin", signin);
users.post("/signout", signout);

users.get("/", [verifyToken, isRoot], getUsers);
users.post("/signup", [verifyToken, isRoot, verifyDuplicates, verifyRol], signup);
users.put("/:id", [verifyToken, isRoot, verifyRol], updateUser);
users.delete("/:id", [verifyToken, isRoot], deleteUser);

export default users;