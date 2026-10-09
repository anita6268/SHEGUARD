import SafetyResource from '../models/SafetyResource.js';

export async function listResources(req, res, next) {
  try {
    const { category, region, includeInactive } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (region) filter.region = region;
    if (includeInactive !== 'true') {
      filter.active = true;
    }
    let resources = await SafetyResource.find(filter).sort({
      isDefault: -1,
      category: 1,
      name: 1,
    });
    if (resources.length === 0 && includeInactive !== 'true') {
      // Seed with defaults if DB is empty (active only)
      await SafetyResource.insertMany([
        { name: 'Police', category: 'police', phone: '100', description: 'National police emergency number', isDefault: true, region: 'India', active: true, lastVerified: new Date() },
        { name: 'Ambulance', category: 'ambulance', phone: '108', description: 'National ambulance number', isDefault: true, region: 'India', active: true, lastVerified: new Date() },
        { name: 'Women Helpline', category: 'women_helpline', phone: '1091', description: 'Women in distress helpline', isDefault: true, region: 'India', active: true, lastVerified: new Date() },
        { name: 'Women Helpline (Universal)', category: 'women_helpline', phone: '181', description: 'Women helpline - domestic violence', isDefault: true, region: 'India', active: true, lastVerified: new Date() },
        { name: 'Emergency Services', category: 'local_emergency', phone: '112', description: 'Single emergency number', isDefault: true, region: 'India', active: true, lastVerified: new Date() },
      ]);
      resources = await SafetyResource.find({ active: true }).sort({
        isDefault: -1,
        category: 1,
        name: 1,
      });
    }
    res.json(resources);
  } catch (err) {
    next(err);
  }
}

export async function createResource(req, res, next) {
  try {
    const resource = await SafetyResource.create(req.body);
    res.status(201).json(resource);
  } catch (err) {
    next(err);
  }
}

export async function updateResource(req, res, next) {
  try {
    const resource = await SafetyResource.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json(resource);
  } catch (err) {
    next(err);
  }
}

export async function deleteResource(req, res, next) {
  try {
    const resource = await SafetyResource.findByIdAndDelete(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json({ message: 'Resource removed' });
  } catch (err) {
    next(err);
  }
}
