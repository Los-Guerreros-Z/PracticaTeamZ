import mongoose from "mongoose";

// Import the secret key and the jsonwebtoken objects
import secret from "../config/configSecret.js";
import jsonwebtoken from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Create the database variable
const Users = mongoose.model('Users');

// Create the signup function
export const signup = async (req, res) => {
    const user = new Users({
        fullname: req.body.fullname,
        email: req.body.email,
        username: req.body.username,
        password: bcrypt.hashSync(req.body.password, 8),
        rol: req.body.rol,
        isRoot: false
    });

    await user.save().then(() => {
        console.log("User was registered successfully!");

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "User was registered successfully!"
        };

        res.status(200).json(msgJson);
    }).catch(err => {
        console.log("error", err);

        const msgJson = {
            status_code: 500,
            status_message: "Server error",
            body_message: err
        };

        res.status(500).json(msgJson);
    });
};

// Create the signin function
export const signin = async (req, res) => {
    await Users.findOne({ username: req.body.username }).then((user) => {
        if (!user) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The user not exists...!"
            };

            return res.status(404).send(msgJson);
        }

        var passwordIsValid = bcrypt.compareSync(
            req.body.password,
            user.password
        );

        if (!passwordIsValid) {
            const msgJson = {
                status_code: 401,
                status_message: "Unauthorized",
                body_message: "The password is invalid...!"
            };

            return res.status(401).json(msgJson);
        }

        var token = jsonwebtoken.sign({ id: user._id }, secret, {
            expiresIn: 86400,
        });

        var nivel = user.rol.toUpperCase();

        req.session.token = token;

        const msgJson = {
            status_code: 200,
            status_message: "Ok",
            body_message: {
                id: user._id,
                username: user.username,
                email: user.email,
                roles: nivel
            }
        };

        res.status(200).send(msgJson);
    }).catch(err => {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).send(msgJson);
    });
};

// Create the signout function
export const signout = async (req, res) => {
    try {
        req.session = null;

        console.log("The user has logged out...!");

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "The user has logged out...!"
        };

        res.status(200).json(msgJson);
    } catch (err) {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).json(msgJson);
    }
};

export const getUsers = async (req, res) => {
    await Users.find({}, { password: 0 }).then(users => {
        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: users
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

export const updateUser = async (req, res) => {
    await Users.findById(req.params.id).then(async user => {
        if (!user) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The user not exists...!"
            };

            return res.status(404).json(msgJson);
        }

        if (user.isRoot === true) {
            const onlyPassword = Object.keys(req.body).length === 1 && req.body.password;

            if (!onlyPassword) {
                const msgJson = {
                    status_code: 403,
                    status_message: "Forbidden",
                    body_message: "The Root user cannot be modified, only the password can be changed"
                };

                return res.status(403).json(msgJson);
            }

            user.password = bcrypt.hashSync(req.body.password, 8);
            await user.save();

            const msgJson = {
                status_code: 200,
                status_message: "OK",
                body_message: "Root password was updated successfully"
            };

            return res.status(200).json(msgJson);
        }

        if (req.body.fullname) user.fullname = req.body.fullname;
        if (req.body.email) user.email = req.body.email;
        if (req.body.username) user.username = req.body.username;
        if (req.body.password) user.password = bcrypt.hashSync(req.body.password, 8);

        if (req.body.rol) {
            if (req.body.rol === "Root") {
                const msgJson = {
                    status_code: 400,
                    status_message: "Bad request",
                    body_message: "The Root rol cannot be assigned manually"
                };

                return res.status(400).json(msgJson);
            }

            user.rol = req.body.rol;
        }

        await user.save();

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "User was updated successfully"
        };

        return res.status(200).json(msgJson);
    }).catch(err => {
        const msgJson = {
            status_code: 500,
            status_message: "Internal Server Error",
            body_message: err
        };

        res.status(500).json(msgJson);
    });
};

export const deleteUser = async (req, res) => {
    await Users.findById(req.params.id).then(async user => {
        if (!user) {
            const msgJson = {
                status_code: 404,
                status_message: "Not found",
                body_message: "The user not exists...!"
            };

            return res.status(404).json(msgJson);
        }

        if (user.isRoot === true) {
            const msgJson = {
                status_code: 403,
                status_message: "Forbidden",
                body_message: "The Root user cannot be deleted"
            };

            return res.status(403).json(msgJson);
        }

        await Users.findByIdAndDelete(req.params.id);

        const msgJson = {
            status_code: 200,
            status_message: "OK",
            body_message: "User was deleted successfully"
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