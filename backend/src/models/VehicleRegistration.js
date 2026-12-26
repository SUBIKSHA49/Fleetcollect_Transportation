
const mongoose = require('mongoose');

const tripExpenseSchema = new mongoose.Schema(
  {
    rentForVehicle: {
      type: Number,
      default: 0,
      min: [0, 'Rent for vehicle cannot be negative'],
    },
    driverSalary: {
      type: Number,
      default: 0,
      min: [0, 'Driver salary cannot be negative'],
    },
    loader1Salary: {
      type: Number,
      default: 0,
      min: [0, 'Loader 1 salary cannot be negative'],
    },
    loader2Salary: {
      type: Number,
      default: 0,
      min: [0, 'Loader 2 salary cannot be negative'],
    },
    totalLaborRentExpense: {
      type: Number,
      default: 0,
      min: 0,
    },
    startingKm: {
      type: Number,
      default: 0,
      min: [0, 'Starting KM cannot be negative'],
    },
    endingKm: {
      type: Number,
      default: 0,
      min: [0, 'Ending KM cannot be negative'],
    },
    totalKm: {
      type: Number,
      default: 0,
      min: 0,
    },
    perKmRate: {
      type: Number,
      default: 0,
      min: [0, 'Per KM rate cannot be negative'],
    },
    totalKmExpense: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalExpense: {
      type: Number,
      default: 0,
      min: 0,
    },
    savedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const vehicleRegistrationSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    monthKey: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Vehicle type is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true,
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      trim: true,
    },
    driver: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
    },
    driverMobile: {
      type: String,
      required: [true, 'Driver mobile number is required'],
      trim: true,
    },
    loaderTLName: {
      type: String,
      required: [true, 'Loader TL name is required'],
      trim: true,
    },
    loaderName: {
      type: String,
      required: [true, 'Loader name is required'],
      trim: true,
    },
    loaderMobile: {
      type: String,
      required: [true, 'Loader mobile number is required'],
      trim: true,
    },
    loader2Name: {
      type: String,
      trim: true,
      default: '',
    },
    loader2Mobile: {
      type: String,
      trim: true,
      default: '',
    },
    startingKilometer: {
      type: Number,
      required: [true, 'Starting kilometer is required'],
      min: [0, 'Starting kilometer cannot be negative'],
    },
    // One trip per day lock logic
    isLocked: {
      type: Boolean,
      default: true,
      index: true,
    },
    tripStatus: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    tripExpense: {
      type: tripExpenseSchema,
      default: () => ({}),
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

module.exports = mongoose.model('VehicleRegistration', vehicleRegistrationSchema);
