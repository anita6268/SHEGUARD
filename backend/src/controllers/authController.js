import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Guardian from '../models/Guardian.js';
import { signToken } from '../utils/jwt.js';
import { addEvent } from '../services/eventService.js';
import SafetyJourney from '../models/SafetyJourney.js';

export async function register(req, res, next) {
    try {
    const { name, email, password, phone } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email already registered' });
    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hash, phone });

    // Auto-link any guardians created with this email before the user registered
    await Guardian.updateMany(
      { email: email.toLowerCase(), linkedUser: null },
      { $set: { linkedUser: user._id } }
    );

    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, phone: user.phone, avatar: user.avatar, theme: user.theme },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });
    const token = signToken(user._id);
    res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, phone: user.phone, avatar: user.avatar, theme: user.theme },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = req.user;
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      theme: user.theme,
      notificationPrefs: user.notificationPrefs,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
        const allowed = ['name', 'phone', 'avatar', 'theme', 'notificationPrefs'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) req.user[k] = req.body[k];
    }
        await req.user.save();
    res.json({
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      avatar: req.user.avatar,
      theme: req.user.theme,
      notificationPrefs: req.user.notificationPrefs,
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}
