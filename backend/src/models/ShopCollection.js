const mongoose = require('mongoose');

const shopCollectionSchema = new mongoose.Schema(
  {
    collectionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    vehicleRecordId: {
      type: String,
      required: [true, 'Vehicle record ID is required'],
      index: true,
    },
    vehicleRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VehicleRegistration',
      required: true,
      index: true,
    },
    monthKey: {
      type: String,
      required: true,
      index: true,
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      trim: true,
      uppercase: true,
    },
    shopNumber: {
      type: String,
      required: [true, 'Shop number is required'],
      trim: true,
    },
    areaDetails: {
      type: String,
      required: [true, 'Area details are required'],
      trim: true,
    },
    supervisorName: {
      type: String,
      required: [true, 'Supervisor name is required'],
      trim: true,
    },
    supervisorMobile: {
      type: String,
      required: [true, 'Supervisor mobile number is required'],
      trim: true,
    },
    // Latitude & Longitude are optional
    latitude: {
      type: Number,
      default: null,
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90'],
    },
    longitude: {
      type: Number,
      default: null,
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180'],
    },
    distanceFromCoimbatore: {
      type: Number,
      default: null,
      index: true,
    },
    imfsActual: { type: Number, default: 0, min: 0 },
    imfsCalculated: { type: Number, default: 0, min: 0 },
    beerActual: { type: Number, default: 0, min: 0 },
    beerCalculated: { type: Number, default: 0, min: 0 },
    iflActual: { type: Number, default: 0, min: 0 },
    iflCalculated: { type: Number, default: 0, min: 0 },
    wineActual: { type: Number, default: 0, min: 0 },
    wineCalculated: { type: Number, default: 0, min: 0 },
    scrapActual: { type: Number, default: 0, min: 0 },
    scrapCalculated: { type: Number, default: 0, min: 0 },
    totalActualCollection: { type: Number, default: 0, min: 0 },
    totalCalculatedCollectionKg: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['shop_saved', 'submitted'],
      default: 'shop_saved',
      index: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    excelSynced: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'createdDate', updatedAt: 'updatedDate' },
  }
);

module.exports = mongoose.model('ShopCollection', shopCollectionSchema);
