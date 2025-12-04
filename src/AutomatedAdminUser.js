import "dotenv/config.js";
import bcrypt from "bcrypt";
import connectDB from "./helpers/db.js";
import User from "./models/User.js";

async function seedAdmin() {
  await connectDB();

  const email = process.env.SEED_ADMIN_EMAIL || "admin@sahli.local";
  const password = process.env.SEED_ADMIN_PASSWORD || "SahliAdmin#123";
  const name = process.env.SEED_ADMIN_NAME || "Sahli Admin";

  let admin = await User.findOne({ email }).select("_id");
  if (admin) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  const hash = await bcrypt.hash(password, 10);
  admin = await User.create({
    name,
    email,
    password: hash,
    roles: ["admin"],
    isActive: true
  });

  console.log("Admin created:", { email, password });
  process.exit(0);
}

seedAdmin().catch((e) => {
  console.error(e);
  process.exit(1);
});
