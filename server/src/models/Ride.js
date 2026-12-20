
import mongoose from 'mongoose';

// Pickup and destination location schema
const placeSchema = new mongoose.Schema({
  address: {
    type: String,
    required: true,
    trim: true
  },
  lat: {
    type: Number,
    required: true,
    min: -90,
    max: 90
  },
  lng: {
    type: Number,
    required: true,
    min: -180,
    max: 180
  }
}, { _id: false });

// Main ride schema
const rideSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  pickup: {
    type: placeSchema,
    required: true
  },

  destination: {
    type: placeSchema,
    required: true
  },

  // Actual driving distance calculated by the backend
  distanceKm: {
    type: Number,
    required: true,
    min: 0.1,
    max: 500
  },

  // Fare calculated by the backend
  fare: {
    type: Number,
    required: true,
    min: 0
  },

  vehicleType: {
    type: String,
    enum: ['sedan', 'hatchback', 'suv'],
    default: 'sedan'
  },

  status: {
    type: String,
    enum: [
      'requested',
      'assigned',
      'accepted',
      'in_progress',
      'completed',
      'cancelled'
    ],
    default: 'requested'
  },

  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid'],
    default: 'unpaid'
  },

  notes: {
    type: String,
    maxlength: 300,
    default: ''
  },

  timeline: [{
    status: {
      type: String
    },
    at: {
      type: Date,
      default: Date.now
    },
    note: {
      type: String
    }
  }]

}, { timestamps: true });

// Database indexes
rideSchema.index({ customer: 1, createdAt: -1 });
rideSchema.index({ driver: 1, status: 1 });

export default mongoose.model('Ride', rideSchema);
