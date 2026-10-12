import SafetyJourney from '../models/SafetyJourney.js';
import JourneyEvent from '../models/JourneyEvent.js';
import CheckIn from '../models/CheckIn.js';
import Emergency from '../models/Emergency.js';
import LocationLog from '../models/LocationLog.js';
import Guardian from '../models/Guardian.js';
import { startJourney, completeJourney, cancelJourney, resolveJourney } from '../services/journeyService.js';
import { processCheckIn } from '../services/checkInService.js';
import { updateLocation, getJourneyLocationHistory } from '../services/locationService.js';
import { addEvent } from '../services/eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';

export async function listJourneys(req, res, next) {
  try {
    const { status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    const journeys = await SafetyJourney.find(filter)
      .populate('guardians', 'name relationship phone email isPrimary active')
      .sort({ createdAt: -1 });
    res.json(journeys);
  } catch (err) {
    next(err);
  }
}

export async function getJourney(req, res, next) {
  try {
    const journey = await SafetyJourney.findOne({ _id: req.params.id, user: req.user._id })
      .populate('guardians')
      .populate('emergency');
    if (!journey) return res.status(404).json({ message: 'Journey not found' });
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function createJourney(req, res, next) {
  try {
    const { name, startLocation, destination, expectedArrival, checkInIntervalMin, guardians, note } = req.body;
    const journey = await SafetyJourney.create({
      user: req.user._id,
      name,
      startLocation,
      destination,
      expectedArrival: new Date(expectedArrival),
      checkInIntervalMin: checkInIntervalMin || 20,
      guardians: guardians || [],
      note: note || '',
      status: 'CREATED',
    });
    await addEvent(journey, req.user._id, 'journey_created', 'Journey created');
    res.status(201).json(journey);
  } catch (err) {
    next(err);
  }
}

export async function startJourneyCtrl(req, res, next) {
  try {
    const journey = await startJourney(req.params.id, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function completeJourneyCtrl(req, res, next) {
  try {
    const journey = await completeJourney(req.params.id, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function cancelJourneyCtrl(req, res, next) {
  try {
    const journey = await cancelJourney(req.params.id, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function resolveJourneyCtrl(req, res, next) {
  try {
    const journey = await resolveJourney(req.params.id, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function checkInCtrl(req, res, next) {
  try {
    const { status, location, note } = req.body;
    const result = await processCheckIn(req.params.id, req.user._id, status, location, note);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function resolveEmergencyCtrl(req, res, next) {
  try {
    // User-initiated emergency resolution on a journey resolves the entire journey.
    // This calls resolveJourney() (EMERGENCY → RESOLVED), which clears nextCheckIn
    // and resolves the associated emergency record.
    const journey = await resolveJourney(req.params.id, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
}

export async function updateLocationCtrl(req, res, next) {
  try {
    const loc = await updateLocation(req.params.id, req.user._id, req.body);
    res.json(loc);
  } catch (err) {
    next(err);
  }
}

export async function getEvents(req, res, next) {
  try {
    const events = await JourneyEvent.find({ journey: req.params.id, user: req.user._id }).sort({ createdAt: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

export async function getCheckIns(req, res, next) {
  try {
    const checkins = await CheckIn.find({ journey: req.params.id, user: req.user._id }).sort({ createdAt: -1 });
    res.json(checkins);
  } catch (err) {
    next(err);
  }
}

export async function getLocationHistory(req, res, next) {
  try {
    const history = await getJourneyLocationHistory(req.params.id, req.user._id);
    res.json(history);
  } catch (err) {
    next(err);
  }
}

export async function getTimeline(req, res, next) {
  try {
    const events = await JourneyEvent.find({ journey: req.params.id, user: req.user._id })
      .sort({ createdAt: 1 })
      .select('type message createdAt meta');
    // Only include check-ins that do NOT have a corresponding JourneyEvent.
    // Every 'safe', 'help', and 'sos' check-in already produces a JourneyEvent
    // (checkin_completed, help_requested, sos_activated respectively), so
    // including them here would create duplicate-looking timeline rows.
    // Check-ins with status 'missed' or any other status without a matching
    // event are still included for completeness.
    const checkins = await CheckIn.find({
      journey: req.params.id,
      user: req.user._id,
      status: { $nin: ['safe', 'help', 'sos'] },
    })
      .sort({ createdAt: 1 })
      .select('status location createdAt');

    const checkinLabels = {
      missed: 'Check-in missed',
    };

    const timeline = [
      ...events.map((e) => ({ kind: 'event', ...e.toObject() })),
      ...checkins.map((c) => ({
        kind: 'checkin',
        type: `checkin_${c.status}`,
        message: checkinLabels[c.status] || c.status,
        status: c.status,
        location: c.location,
        createdAt: c.createdAt,
      })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    res.json(timeline);
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req, res, next) {
  try {
    const { range } = req.query;
    const filter = { user: req.user._id, status: { $in: ['COMPLETED', 'CANCELLED'] } };
    if (range && range !== 'all') {
      const days = range === 'today' ? 1 : range === '7' ? 7 : range === '30' ? 30 : 0;
      if (days) {
        filter.createdAt = { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
      }
    }
    const journeys = await SafetyJourney.find(filter).sort({ createdAt: -1 }).limit(100);
    const events = await JourneyEvent.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(200);
    res.json({ journeys, events });
  } catch (err) {
    next(err);
  }
}
