require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Employee = require("./models/Employee");
const User = require("./models/User");
const { protect, adminOnly } = require("./middleware/auth");

const app = express();
app.use(express.json());
app.use(express.static("public"));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("Database connected"))
  .catch((err) => console.log("Database error:", err.message));

const DUPLICATE_MSG = "An employee with this email already exists";

// ---------- AUTH ROUTES ----------

// SIGNUP: the first user becomes admin, everyone after is a normal user
app.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ error: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const isFirstUser = (await User.countDocuments()) === 0;

    await User.create({
      name,
      email: cleanEmail,
      password: hashedPassword,
      role: isFirstUser ? "admin" : "user",
    });

    res.status(201).json({ message: "Account created. Please log in." });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// LOGIN: check password and return a token
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || "").trim().toLowerCase() });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const match = await bcrypt.compare(password || "", user.password);
    if (!match) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user._id, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ token, name: user.name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EMPLOYEE ROUTES (protected) ----------

// READ: any logged-in user can view employees
app.get("/employees", protect, async (req, res) => {
  try {
    const employees = await Employee.find();
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE: admin only
app.post("/employees", protect, adminOnly, async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const existing = await Employee.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: DUPLICATE_MSG });
    }
    const employee = await Employee.create({ ...req.body, email });
    res.status(201).json(employee);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: DUPLICATE_MSG });
    }
    res.status(400).json({ error: err.message });
  }
});

// UPDATE: admin only
app.put("/employees/:id", protect, adminOnly, async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const existing = await Employee.findOne({ email, _id: { $ne: req.params.id } });
    if (existing) {
      return res.status(400).json({ error: DUPLICATE_MSG });
    }
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { ...req.body, email },
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ error: "Employee not found" });
    res.json(employee);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: DUPLICATE_MSG });
    }
    res.status(400).json({ error: err.message });
  }
});

// DELETE: admin only
app.delete("/employees/:id", protect, adminOnly, async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ error: "Employee not found" });
    res.json({ message: "Employee deleted successfully" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});