import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mental_wellness",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:8000",
  nodeEnv: process.env.NODE_ENV || "development",
};
