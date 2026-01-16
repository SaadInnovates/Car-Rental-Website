import path from "path";
import multer from "multer";
import {
  getUserById,
  updateUserById,
  deleteUserById,
  getBookingsByUserId,
  becomeHostById,
  getUserRoleById,
} from "../models/userModel.js";

// Multer for profile image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/images");
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user.id}${path.extname(file.originalname)}`);
  },
});
export const upload = multer({ storage });

// Get user profile
const getProfile = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update user profile
// userController.js - Update the updateProfile function
const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    // First, get the current user to preserve email
    const currentUser = await getUserById(req.user.id);
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Build update object with preserved email
    const updateData = {
      name: name || currentUser.name,
      phone: phone || currentUser.phone,
      email: currentUser.email, // Preserve the email
      updated_at: new Date(),
    };

    // Only add profile_image if file exists
    if (req.file) {
      updateData.profile_image = `images/${req.user.id}${path.extname(
        req.file.originalname
      )}`;
    }

    const updatedUser = await updateUserById(req.user.id, updateData);

    res.json(updatedUser);
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ message: err.message });
  }
};

// Delete user profile
const deleteProfile = async (req, res) => {
  try {
    await deleteUserById(req.user.id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get bookings for user
const getUserBookings = async (req, res) => {
  try {
    const bookings = await getBookingsByUserId(req.user.id);
    res.json(bookings);
  } catch (err) {
    console.error("Bookings fetch error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Become a host
const becomeHost = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "host")
      return res.status(400).json({ message: "You are already a host" });

    const updatedUser = await becomeHostById(req.user.id);

    res.json({
      message: "You are now a host!",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Become host error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// Check host status
const checkHostStatus = async (req, res) => {
  try {
    const role = await getUserRoleById(req.user.id);
    res.json(role);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export {
  getProfile,
  updateProfile,
  deleteProfile,
  getUserBookings,
  becomeHost,
  checkHostStatus,
};
