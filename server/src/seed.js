import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Ride from './models/Ride.js';

await connectDB();
await User.deleteMany({ email: { $in: ['admin@rideflow.dev', 'driver@rideflow.dev', 'customer@rideflow.dev'] } });
const [admin, driver, customer] = await User.create([
  { name: 'RideFlow Admin', email: 'admin@rideflow.dev', password: 'Admin123!', role: 'admin', phone: '9000000001' },
  { name: 'Demo Driver', email: 'driver@rideflow.dev', password: 'Driver123!', role: 'driver', phone: '9000000002', isAvailable: true,
    vehicle: { make: 'Maruti', model: 'Dzire', plateNumber: 'MH 02 AB 1234', color: 'White', vehicleType: 'sedan' } },
  { name: 'Demo Customer', email: 'customer@rideflow.dev', password: 'Customer123!', role: 'customer', phone: '9000000003' }
]);
await Ride.deleteMany({ customer: customer._id });
await Ride.create({
  customer: customer._id, pickup: { address: 'Kharghar, Navi Mumbai' }, destination: { address: 'Belapur, Navi Mumbai' },
  distanceKm: 7, fare: 148, status: 'requested', timeline: [{ status: 'requested', note: 'Seed sample ride' }]
});
console.log('Seed complete. Demo accounts created.');
await mongoose.disconnect();
