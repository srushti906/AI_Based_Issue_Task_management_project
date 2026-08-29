const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ msg: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role
    });

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ msg: "User not found" });

    if (user.isActive!=null&&!user.isActive)
      return res.status(403).json({ msg: "Account deactivated" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ msg: "Wrong password" });

    user.lastLogin = new Date();
   
     await user.save();


    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    });

  } catch (err) {
    // res.status(500).json({ msg: "Server error" });
  res.status(500).json({ msg: err.message });
  }
};

exports.getUserWorkload = async (req, res) => {
  const userId = req.params.userId;

  const total = await Task.countDocuments({
    assignedTo: userId,
    isDeleted: false
  });

  const completed = await Task.countDocuments({
    assignedTo: userId,
    status: "COMPLETED",
    isDeleted: false
  });

  res.json({
    total,
    completed,
    pending: total - completed
  });
};

exports.changeUserRole = async (req, res) => {
  try {
    if (req.user.role !== "admin"&&req.user.role !== "ADMIN") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { role } = req.body;
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({ msg: "User not found" });

    user.role = role;
    await user.save();

    res.json({ msg: "Role updated successfully" });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    if (req.user.role !== "admin"&&req.user.role !== "ADMIN") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const user = await User.findById(req.params.id);
    if (!user)
      return res.status(404).json({ msg: "User not found" });

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      msg: `User ${user.isActive ? "activated" : "deactivated"} successfully`
    });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.changeMyPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch)
      return res.status(400).json({ msg: "Current password incorrect" });
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;

    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        msg: "Password must be at least 8 characters long and include letters and numbers",
      });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ msg: "New password must be different from current password" });
    }
    const hashed = await bcrypt.hash(newPassword, 10);

    user.password = hashed;
    user.mustChangePassword = false;

    await user.save();

    res.json({ msg: "Password changed successfully" });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    const user = await User.findById(req.user.id);

    if (email) {
      const existing = await User.findOne({ email });

      if (existing && existing._id.toString() !== user._id.toString()) {
        return res.status(400).json({
          msg: "Email already registered"
        });
      }
    }

    if (name) user.name = name;
    if (email) user.email = email;

    await user.save();

    res.json({
      msg: "Profile updated",
      user: {
        name: user.name,
        email: user.email
      }
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getMyProfile = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  res.json(user);
};