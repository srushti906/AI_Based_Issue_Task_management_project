const ROLES = require("../config/roles");
const mongoose = require("mongoose");
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },

  email: {
    type: String,
    unique: true,
    required: true
  },

  password: { type: String, required: true },

  role: {
    type: String,
    enum: Object.values(ROLES),
    default: ROLES.JUNIOR_DEV,
  },

  avatar: String,

  isActive: { type: Boolean, default: true },

   mustChangePassword: {
    type: Boolean,
    default: true
    },
  
  lastLogin: Date,

 

}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);
