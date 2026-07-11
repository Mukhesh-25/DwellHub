require("dotenv").config();

const mongoose = require("mongoose");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const initData = require("./data.js");
const Listing = require("../models/listing");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";
const geocodingClient = mbxGeocoding({
  accessToken: process.env.MAP_TOKEN,
});

async function geocodeLocation(location, country) {
  const query = [location, country].filter(Boolean).join(", ");

  if (!query || !process.env.MAP_TOKEN) {
    return null;
  }

  try {
    const response = await geocodingClient
      .forwardGeocode({ query, limit: 1 })
      .send();

    return response.body.features[0]?.geometry || null;
  } catch (err) {
    console.log("Geocoding failed:", err.message);
    return null;
  }
}

async function main() {
  await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
  const existing = await Listing.countDocuments();
  if (existing > 0) {
    console.log("Listings already exist, skipping seed.");
    return;
  }

  const listings = [];

  for (const obj of initData.data) {
    const geometry = await geocodeLocation(obj.location, obj.country);
    listings.push({
      ...obj,
      owner: "6a1f1b499d654610a1f20b25",
      geometry: geometry || {
        type: "Point",
        coordinates: [0, 0],
      },
    });
  }

  await Listing.insertMany(listings);
  console.log("data was initialized");
};

main()
  .then(async () => {
    console.log("connected to DB");
    await initDB();
    await mongoose.disconnect();
  })
  .catch((err) => {
    console.log(err);
  });