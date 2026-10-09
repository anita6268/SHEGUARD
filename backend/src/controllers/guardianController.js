import Guardian from '../models/Guardian.js';
import User from '../models/User.js';

export async function listGuardians(req, res, next) {
  try {
    const guardians = await Guardian.find({ owner: req.user._id }).sort({ isPrimary: -1, priority: 1, createdAt: -1 });
    res.json(guardians);
  } catch (err) {
    next(err);
  }
}

export async function createGuardian(req, res, next) {
  try {
            const { email, ...rest } = req.body;
    const guardianData = { ...rest, email, owner: req.user._id };

    // Auto-link guardian to an existing user by email
    if (email) {
      const matchedUser = await User.findOne({ email: email.toLowerCase() });
      if (matchedUser) guardianData.linkedUser = matchedUser._id;
    }

    const g = await Guardian.create(guardianData);
    if (g.isPrimary) {
      await Guardian.updateMany({ owner: req.user._id, _id: { $ne: g._id } }, { isPrimary: false });
    }
    res.status(201).json(g);
  } catch (err) {
    next(err);
  }
}

export async function updateGuardian(req, res, next) {
  try {
    const g = await Guardian.findOne({ _id: req.params.id, owner: req.user._id });
    if (!g) return res.status(404).json({ message: 'Guardian not found' });
    const allowed = ['name', 'relationship', 'phone', 'email', 'priority', 'isPrimary', 'active'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) g[k] = req.body[k];
    }
    await g.save();
    if (g.isPrimary) {
      await Guardian.updateMany({ owner: req.user._id, _id: { $ne: g._id } }, { isPrimary: false });
    }
    res.json(g);
  } catch (err) {
    next(err);
  }
}

export async function deleteGuardian(req, res, next) {
  try {
    const g = await Guardian.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!g) return res.status(404).json({ message: 'Guardian not found' });
    res.json({ message: 'Guardian removed' });
  } catch (err) {
    next(err);
  }
}

export async function setPrimary(req, res, next) {
  try {
    await Guardian.updateMany({ owner: req.user._id }, { isPrimary: false });
    const g = await Guardian.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { isPrimary: true },
      { new: true }
    );
    if (!g) return res.status(404).json({ message: 'Guardian not found' });
    res.json(g);
  } catch (err) {
    next(err);
  }
}
