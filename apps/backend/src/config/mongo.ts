import mongoose from "mongoose";

let isConnected = 0;

export async function connectMongo(uri = process.env.MONGO_URL!) {
    if (!uri) throw new Error("MONGO_URL is not defined");
    if (isConnected) return;

    await mongoose.connect(uri, {
        maxPoolSize: 20,
    })

    isConnected = 1
    console.log("✅ MongoDB connected");
}

export async function disconnectMongo() {
    await mongoose.connection.close();
    isConnected = 0
}