import { Router } from 'express';
import Ride from '../models/Ride.js';
import User from '../models/User.js';
import { protect, allow } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect, allow('admin'));

router.get('/dashboard', asyncHandler(async (req, res) => {
  const [users, drivers, rides, completed, revenue] = await Promise.all([
    User.countDocuments({ role: 'customer' }), User.countDocuments({ role: 'driver' }),
    Ride.countDocuments(), Ride.countDocuments({ status: 'completed' }),
    Ride.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$fare' } } }])
  ]);
  const recent = await Ride.find().populate('customer', 'name').populate('driver', 'name').sort({ createdAt: -1 }).limit(8);
  res.json({ stats: { users, drivers, rides, completed, revenue: revenue[0]?.total || 0 }, recent });
}));

router.get('/rides', asyncHandler(async (req, res) => {
  const rides = await Ride.find().populate('customer', 'name email phone').populate('driver', 'name phone vehicle').sort({ createdAt: -1 });
  res.json({ rides });
}));

router.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ users });
}));

router.patch('/rides/:id/assign', asyncHandler(async (req, res) => {
  const driver = await User.findOne({ _id: req.body.driverId, role: 'driver', active: true, isAvailable: true });
  if (!driver) return res.status(400).json({ message: 'Choose an active, available driver.' });
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found.' });
  if (!['requested', 'assigned'].includes(ride.status)) return res.status(400).json({ message: 'Ride cannot be assigned in its current state.' });
  const alreadyAssigned = await Ride.exists({ driver: driver._id, status: { $in: ['assigned', 'accepted', 'in_progress'] } });
  if (alreadyAssigned) return res.status(409).json({ message: 'Driver already has an active ride.' });
  ride.driver = driver._id;
  ride.status = 'assigned';
  ride.timeline.push({ status: 'assigned', note: `Assigned to ${driver.name}` });
  driver.isAvailable = false;
  await Promise.all([ride.save(), driver.save()]);
  res.json({ ride });
}));

router.patch('/users/:id/active', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role === 'admin') return res.status(404).json({ message: 'User not found.' });
  user.active = Boolean(req.body.active);
  await user.save();
  res.json({ user: { id: user._id, active: user.active } });
}));
export default router;
