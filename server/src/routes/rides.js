
import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import Ride from '../models/Ride.js';
import { protect, allow } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(protect, allow('customer'));

// Vehicle-specific pricing
const vehicleRates = {
  hatchback: {
    baseFare: 40,
    perKm: 12
  },
  sedan: {
    baseFare: 50,
    perKm: 14
  },
  suv: {
    baseFare: 80,
    perKm: 18
  }
};

// Calculate fare based on distance and vehicle
function calculateVehicleFare(distanceKm, vehicleType) {
  const rate = vehicleRates[vehicleType];

  if (!rate) {
    throw new Error('Invalid vehicle type.');
  }

  return Math.round(
    rate.baseFare + distanceKm * rate.perKm
  );
}

// Validate location coordinates
function validCoordinates(place) {
  const lat = Number(place?.lat);
  const lng = Number(place?.lng);

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

// Calculate actual driving distance using OSRM
async function calculateRoadDistance(pickup, destination) {
  const coordinates =
    `${pickup.lng},${pickup.lat};${destination.lng},${destination.lat}`;

  const url =
    `https://router.project-osrm.org/route/v1/driving/${coordinates}` +
    '?overview=false&alternatives=false&steps=false';

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Routing service is currently unavailable.');
  }

  const result = await response.json();

  if (result.code !== 'Ok' || !result.routes?.length) {
    throw new Error('No driving route found for these locations.');
  }

  // Convert metres to kilometres and round to one decimal
  const distanceKm = Number(
    (result.routes[0].distance / 1000).toFixed(1)
  );

  if (
    !Number.isFinite(distanceKm) ||
    distanceKm < 0.1 ||
    distanceKm > 500
  ) {
    throw new Error('The calculated route distance is invalid.');
  }

  return distanceKm;
}

// GET /rides/estimate
// Example: /rides/estimate?distanceKm=10&vehicleType=suv
router.get('/estimate', (req, res) => {
  const distanceKm = Number(req.query.distanceKm);
  const vehicleType = String(
    req.query.vehicleType || 'sedan'
  ).toLowerCase();

  if (
    !Number.isFinite(distanceKm) ||
    distanceKm < 0.1 ||
    distanceKm > 500
  ) {
    return res.status(400).json({
      message: 'Please provide a valid distance.'
    });
  }

  if (!vehicleRates[vehicleType]) {
    return res.status(400).json({
      message: 'Please select a valid vehicle type.'
    });
  }

  const fare = calculateVehicleFare(distanceKm, vehicleType);

  res.json({
    distanceKm,
    vehicleType,
    fare,
    currency: 'INR',
    pricing: vehicleRates[vehicleType]
  });
});

// POST /rides
// Create a new ride with backend-calculated distance and fare
router.post('/', [
  body('pickup.address').trim().notEmpty(),
  body('pickup.lat').isFloat({ min: -90, max: 90 }),
  body('pickup.lng').isFloat({ min: -180, max: 180 }),

  body('destination.address').trim().notEmpty(),
  body('destination.lat').isFloat({ min: -90, max: 90 }),
  body('destination.lng').isFloat({ min: -180, max: 180 }),

  body('vehicleType')
    .optional()
    .isIn(['sedan', 'hatchback', 'suv']),

  body('notes')
    .optional()
    .isString()
    .isLength({ max: 300 })

], asyncHandler(async (req, res) => {

  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Please provide valid pickup, destination and vehicle details.',
      errors: errors.array()
    });
  }

  const { pickup, destination } = req.body;

  const vehicleType = String(
    req.body.vehicleType || 'sedan'
  ).toLowerCase();

  if (!validCoordinates(pickup) || !validCoordinates(destination)) {
    return res.status(400).json({
      message: 'Valid pickup and destination coordinates are required.'
    });
  }

  // Calculate actual road distance on the backend
  const distanceKm = await calculateRoadDistance(
    pickup,
    destination
  );

  // Calculate fare using selected vehicle
  const fare = calculateVehicleFare(
    distanceKm,
    vehicleType
  );

  // Save ride
  const ride = await Ride.create({
    customer: req.user._id,

    pickup: {
      address: pickup.address,
      lat: Number(pickup.lat),
      lng: Number(pickup.lng)
    },

    destination: {
      address: destination.address,
      lat: Number(destination.lat),
      lng: Number(destination.lng)
    },

    distanceKm,
    fare,
    vehicleType,
    notes: req.body.notes || '',

    timeline: [{
      status: 'requested',
      note: 'Ride requested'
    }]
  });

  res.status(201).json({
    message: 'Ride requested successfully.',
    ride
  });
}));

// GET /rides/my
// Customer ride history
router.get('/my', asyncHandler(async (req, res) => {
  const rides = await Ride.find({
    customer: req.user._id
  })
    .populate('driver', 'name phone vehicle')
    .sort({ createdAt: -1 });

  res.json({ rides });
}));

// PATCH /rides/:id/cancel
// Cancel a customer ride
router.patch('/:id/cancel', asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({
    _id: req.params.id,
    customer: req.user._id
  });

  if (!ride) {
    return res.status(404).json({
      message: 'Ride not found.'
    });
  }

  if (!['requested', 'assigned'].includes(ride.status)) {
    return res.status(400).json({
      message: 'This ride can no longer be cancelled.'
    });
  }

  ride.status = 'cancelled';

  ride.timeline.push({
    status: 'cancelled',
    note: 'Cancelled by customer'
  });

  await ride.save();

  res.json({ ride });
}));

export default router;
