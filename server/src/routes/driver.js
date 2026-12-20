import { Router } from 'express';
import Ride from '../models/Ride.js';
import User from '../models/User.js';
import { protect, allow } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect, allow('driver'));

router.get('/rides', asyncHandler(async (req, res) => {
  const rides = await Ride.find({ driver: req.user._id }).populate('customer', 'name phone').sort({ createdAt: -1 });
  res.json({ rides });
}));

router.patch('/availability', asyncHandler(async (req, res) => {
  req.user.isAvailable = Boolean(req.body.isAvailable);
  await req.user.save();
  res.json({ isAvailable: req.user.isAvailable });
}));

router.patch('/rides/:id/status', asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
  if (!ride) return res.status(404).json({ message: 'Assigned ride not found.' });
  const allowed = { assigned: ['accepted'], accepted: ['in_progress'], in_progress: ['completed'] };
  if (!allowed[ride.status]?.includes(req.body.status)) return res.status(400).json({ message: 'Invalid ride status transition.' });
  ride.status = req.body.status;
  ride.timeline.push({ status: ride.status, note: `Updated by driver` });
  await ride.save();
  if (ride.status === 'completed') {
    req.user.isAvailable = true;
    await req.user.save();
  }
  res.json({ ride });
}));
export default router;
