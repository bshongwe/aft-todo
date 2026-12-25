import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";

const mongoClient = getMongoClient();
const database = mongoClient.db(getDatabaseName());
const appUrl = process.env.APP_URL || "http://localhost:3000";

export const auth = betterAuth({
  appName: "AFT ToDo",
  baseURL: appUrl,
  secret: process.env.AUTH_SECRET,
  trustedOrigins: [appUrl],
  database: mongodbAdapter(database, { client: mongoClient }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
