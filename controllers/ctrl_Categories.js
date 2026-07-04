import mongoose from "mongoose";

const Categories = mongoose.model('Categories');

const allowedMimes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];

const parseImageBase64 = (imageBase64, mime) => {
    let cleanBase64 = imageBase64;
    let finalMime = mime;

    const dataUrlMatch = imageBase64.match(/^data:(image\/png|image\/jpeg|image\/jpg|image\/webp|image\/gif);base64,(.+)$/i);

    if (dataUrlMatch) {
        finalMime = dataUrlMatch[1];
        cleanBase64 = dataUrlMatch[2];
    }

    if (!finalMime || !allowedMimes.includes(finalMime)) {
        return {
            error: "Mime inválido. Solo se permite png, jpeg, jpg, webp o gif."
        };
    }

    const imageBuffer = Buffer.from(cleanBase64, "base64");

    if (!imageBuffer || imageBuffer.length === 0) {
        return {
            error: "La imagen no contiene datos válidos."
        };
    }

    if (imageBuffer.length > 1024 * 1024) {
        return {
            error: "La imagen supera el tamaño máximo permitido de 1MB."
        };
    }

    return {
        imageBuffer,
        finalMime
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
    await Categories.findById(req.params.id).then(category => {
        if (!category) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The category not exists"
            };

            return res.status(404).json(msgJson);
        }

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: categoryResponse(category, true)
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

export const addCategories = async (req, res) => {
    const { categoryID, categoryName, description, imageBase64, mime } = req.body;

    if (!categoryID || !categoryName || !description || !imageBase64) {
        const msgJson = {
            status_code: 400,
            status_message: "Bad request",
            body_message: "categoryID, categoryName, description and imageBase64 are required"
        };

        return res.status(400).json(msgJson);
    }

    const imageData = parseImageBase64(imageBase64, mime);

    if (imageData.error) {
        const msgJson = {
            status_code: 400,
            status_message: "Bad request",
            body_message: imageData.error
        };

        return res.status(400).json(msgJson);
    }

    await Categories.findOne({ categoryID }).then(async categoryExists => {
        if (categoryExists) {
            const msgJson = {
                status_code: 400,
                status_message: "Bad request",
                body_message: "The CategoryID already exists"
            };

            return res.status(400).json(msgJson);
        }

        const category = new Categories({
            categoryID,
            categoryName,
            description,
            image: imageData.imageBuffer,
            mime: imageData.finalMime
        });

        await category.save();

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "Category was registered successfully"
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

export const updCategories = async (req, res) => {
    await Categories.findById(req.params.id).then(async category => {
        if (!category) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The category not exists"
            };

            return res.status(404).json(msgJson);
        }

        if (req.body.categoryName) category.categoryName = req.body.categoryName;
        if (req.body.description) category.description = req.body.description;

        if (req.body.imageBase64) {
            const imageData = parseImageBase64(req.body.imageBase64, req.body.mime);

            if (imageData.error) {
                const msgJson = {
                    status_code: 400,
                    status_message: "Bad request",
                    body_message: imageData.error
                };

                return res.status(400).json(msgJson);
            }

            category.image = imageData.imageBuffer;
            category.mime = imageData.finalMime;
        }

        await category.save();

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "Category was updated successfully"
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

export const delCategories = async (req, res) => {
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