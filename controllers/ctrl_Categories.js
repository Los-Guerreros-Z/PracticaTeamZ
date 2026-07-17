import mongoose from "mongoose";

const Categories = mongoose.model('Categories');

const allowedMimes = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/gif"
];

const isValidBase64 = (value) => {
    if (typeof value !== "string" || value.length === 0) {
        return false;
    }

    const cleanValue = value.replace(/\s/g, "");

    if (cleanValue.length % 4 !== 0) {
        return false;
    }

    return /^[A-Za-z0-9+/]+={0,2}$/.test(cleanValue);
};

const detectImageMime = (buffer) => {
    // JPEG: FF D8 FF
    if (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) {
        return "image/jpeg";
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return "image/png";
    }

    // GIF87a o GIF89a
    const header6 = buffer.subarray(0, 6).toString("ascii");

    if (header6 === "GIF87a" || header6 === "GIF89a") {
        return "image/gif";
    }

    // WEBP: RIFF....WEBP
    if (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return "image/webp";
    }

    return null;
};

const parseImageBase64 = (imageBase64, mime) => {
    if (!imageBase64 || typeof imageBase64 !== "string") {
        throw new Error("Image is required in Base64 format");
    }

    let finalMime = mime;
    let cleanBase64 = imageBase64.trim();

    if (cleanBase64.includes(";base64,")) {
        const parts = cleanBase64.split(";base64,");

        if (parts.length !== 2) {
            throw new Error("Invalid Base64 image format");
        }

        finalMime = parts[0].replace("data:", "");
        cleanBase64 = parts[1];
    }

    cleanBase64 = cleanBase64.replace(/\s/g, "");

    if (!allowedMimes.includes(finalMime)) {
        throw new Error("Invalid image mime type");
    }

    if (!isValidBase64(cleanBase64)) {
        throw new Error("Invalid Base64 content");
    }

    const imageBuffer = Buffer.from(cleanBase64, "base64");

    if (!imageBuffer || imageBuffer.length === 0) {
        throw new Error("Invalid image data");
    }

    if (imageBuffer.length > 1024 * 1024) {
        throw new Error("Image size exceeds 1MB");
    }

    const detectedMime = detectImageMime(imageBuffer);

    if (!detectedMime) {
        throw new Error("The Base64 content is not a valid image");
    }

    const normalizedMime =
        finalMime === "image/jpg" ? "image/jpeg" : finalMime;

    if (detectedMime !== normalizedMime) {
        throw new Error(
            `The image content does not match the declared MIME type: ${finalMime}`
        );
    }

    return {
        image: imageBuffer,
        mime: detectedMime
    };
};

const categoryResponse = (category, includeImage = false) => {
    const response = {
        id: category._id,
        categoryID: category.categoryID,
        categoryName: category.categoryName,
        description: category.description,
        mime: category.mime,
        hasImage: !!category.image
    };

    if (includeImage) {
        response.imageBase64 = category.image.toString("base64");
    }

    return response;
};

export const getCategories = async (req, res) => {
    await Categories.find().then(categories => {
        const categoriesResponse = categories.map(category => {
            return {
                id: category._id,
                categoryID: category.categoryID,
                categoryName: category.categoryName,
                description: category.description,
                mime: category.mime,
                hasImage: !!category.image,
                imageBase64: category.image ? category.image.toString("base64") : null
            };
        });

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: categoriesResponse
        };

        res.status(200).json(msgJson);
    }).catch(err => {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).json(msgJson);
    });
};

export const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status_code: 400,
                status_message: "Bad Request",
                body_message: "Invalid category ID"
            });
        }

        const category = await Categories.findById(id);

        if (!category) {
            return res.status(404).json({
                status_code: 404,
                status_message: "Not Found",
                body_message: "Category was not found"
            });
        }

        return res.status(200).json({
            status_code: 200,
            status_message: "OK",
            body_message: category
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: error.message
        });
    }
};

export const addCategories = async (req, res) => {
    try {
        const {
            categoryID,
            categoryName,
            description,
            imageBase64,
            mime
        } = req.body;

        if (
            !categoryID ||
            !categoryName ||
            !description ||
            !imageBase64 ||
            !mime
        ) {
            return res.status(400).json({
                status_code: 400,
                status_message: "Bad Request",
                body_message: "All fields are required"
            });
        }

        const categoryExists = await Categories.findOne({ categoryID });

        if (categoryExists) {
            return res.status(400).json({
                status_code: 400,
                status_message: "Bad Request",
                body_message: "Category ID already exists"
            });
        }

        // Esta línea debe ejecutarse antes de guardar.
        // Si el Base64 es falso, lanza un error.
        const parsedImage = parseImageBase64(imageBase64, mime);

        const category = new Categories({
            categoryID,
            categoryName,
            description,
            image: parsedImage.image,
            mime: parsedImage.mime
        });

        await category.save();

        return res.status(201).json({
            status_code: 201,
            status_message: "Created",
            body_message: "Category was registered successfully"
        });

    } catch (error) {
        console.error("Category validation error:", error.message);

        const validationMessages = [
            "Image is required in Base64 format",
            "Invalid Base64 image format",
            "Invalid image mime type",
            "Invalid Base64 content",
            "Invalid image data",
            "Image size exceeds 1MB",
            "The Base64 content is not a valid image",
            "The image content does not match"
        ];

        const isValidationError = validationMessages.some((message) =>
            error.message.includes(message)
        );

        return res.status(isValidationError ? 400 : 500).json({
            status_code: isValidationError ? 400 : 500,
            status_message: isValidationError
                ? "Bad Request"
                : "Internal Server Error",
            body_message: error.message
        });
    }
};
export const updCategories = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status_code: 400,
                status_message: "Bad Request",
                body_message: "Invalid category ID"
            });
        }

        const category = await Categories.findById(id);

        if (!category) {
            return res.status(404).json({
                status_code: 404,
                status_message: "Not Found",
                body_message: "Category was not found"
            });
        }

        const {
            categoryID,
            categoryName,
            description,
            imageBase64,
            mime
        } = req.body;

        if (categoryID !== undefined) {
            category.categoryID = categoryID;
        }

        if (categoryName !== undefined) {
            category.categoryName = categoryName;
        }

        if (description !== undefined) {
            category.description = description;
        }

        if (imageBase64 !== undefined || mime !== undefined) {
            if (!imageBase64 || !mime) {
                return res.status(400).json({
                    status_code: 400,
                    status_message: "Bad Request",
                    body_message: "Both imageBase64 and mime are required"
                });
            }

            const parsedImage = parseImageBase64(imageBase64, mime);

            category.image = parsedImage.image;
            category.mime = parsedImage.mime;
        }

        await category.save();

        return res.status(200).json({
            status_code: 200,
            status_message: "OK",
            body_message: "Category was updated successfully"
        });

    } catch (error) {
        console.error("Error updating category:", error);

        const validationMessages = [
            "Image is required in Base64 format",
            "Invalid Base64 image format",
            "Invalid image mime type",
            "Invalid Base64 content",
            "Invalid image data",
            "Image size exceeds 1MB",
            "The Base64 content is not a valid image",
            "The image content does not match"
        ];

        const isValidationError = validationMessages.some((message) =>
            error.message.includes(message)
        );

        return res.status(isValidationError ? 400 : 500).json({
            status_code: isValidationError ? 400 : 500,
            status_message: isValidationError
                ? "Bad Request"
                : "Internal Server Error",
            body_message: error.message
        });
    }
};

export const delCategories = async (req, res) => {
    const { id } = req.params;

if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
        status_code: 400,
        status_message: "Bad Request",
        body_message: "Invalid category ID"
    });
}
    await Categories.findById(req.params.id).then(async category => {
        if (!category) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The category not exists"
            };

            return res.status(404).json(msgJson);
        }

        await Categories.findByIdAndDelete(req.params.id);

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "Category was deleted successfully"
        };

        res.status(200).json(msgJson);
    }).catch(err => {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).json(msgJson);
    });
};

//exporta constante, obteniendo su imagen y su Id por parametros y lo devuelve en Base64
export const getCategoryImage = async (req, res) => {
    await Categories.findById(req.params.id).then(category => {
        if (!category) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The category not exists"
            };

            return res.status(404).json(msgJson);
        }

        if (!category.image) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The category does not have image"
            };

            return res.status(404).json(msgJson);
        }

        res.set("Content-Type", category.mime);
        res.send(category.image);
    }).catch(err => {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).json(msgJson);
    });
};