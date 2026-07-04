import mongoose from "mongoose";

const schCategories = new mongoose.Schema({
    categoryID: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true
    },
    categoryName: { 
        type: String, 
        required: true,
        trim: true
    },
    description: { 
        type: String, 
        required: true,
        trim: true
    },
    image: { 
        type: Buffer, 
        required: true
    },
    mime: { 
        type: String, 
        required: true,
        enum: ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]
    }
});

mongoose.model('Categories', schCategories);