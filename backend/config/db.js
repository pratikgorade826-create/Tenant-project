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

// Gracefully close MongoDB connection
const closeDB = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close(false);
        console.log("[DB] MongoDB connection closed cleanly");
    }
};

module.exports = { connectDB, closeDB };
