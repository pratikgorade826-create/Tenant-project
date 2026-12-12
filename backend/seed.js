require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Tenant = require("./models/Tenant");

const seedCompanyA = async () => {
    await connectDB();
};

seedCompanyA();