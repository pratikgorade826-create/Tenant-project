const mongoose = require("mongoose");

const connectDB = async () => {
    const conn = await mongoose.connect(
        process.env.MONGO_URI ||
        "mongodb://127.0.0.1:27017/tenantos_master"
    );

    console.log(`Master DB Connected: ${conn.connection.host}`);

    return conn;
};

module.exports = connectDB;
