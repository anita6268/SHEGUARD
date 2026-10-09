import CommunityReport from '../models/CommunityReport.js';

export async function listReports(req, res, next) {
  try {
    const { category, status } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    const reports = await CommunityReport.find(filter)
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json(reports);
  } catch (err) {
    next(err);
  }
}

export async function createReport(req, res, next) {
  try {
    const report = await CommunityReport.create({ ...req.body, user: req.user._id });
    res.status(201).json(report);
  } catch (err) {
    next(err);
  }
}

export async function getReport(req, res, next) {
  try {
    const report = await CommunityReport.findById(req.params.id).populate('user', 'name');
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) {
    next(err);
  }
}

export async function deleteReport(req, res, next) {
  try {
    const report = await CommunityReport.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json({ message: 'Report removed' });
  } catch (err) {
    next(err);
  }
}
