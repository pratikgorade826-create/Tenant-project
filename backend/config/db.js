const mongoose = require("mongoose");
const { loadBackendEnv, getMongoUri } = require("./env");

const connectDB = async () => {
    loadBackendEnv();

    try {
        const conn = await mongoose.connect(getMongoUri());

        console.log(`Master DB Connected: ${conn.connection.host}`);

        return conn;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        throw error;
    }
};

module.exports = connectDB;
