const mongoose = require('mongoose');

const areaMasterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Area name is required'],
      trim: true,
      unique: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const shopMasterSchema = new mongoose.Schema(
  {
    shopNumber: {
      type: String,
      required: [true, 'Shop number is required'],
      trim: true,
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      trim: true,
      index: true,
    },
    areaDetails: {
      type: String,
      trim: true,
      default: '',
    },
    supervisorName: {
      type: String,
      trim: true,
      default: '',
    },
    supervisorMobile: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

shopMasterSchema.index({ shopNumber: 1, area: 1 }, { unique: true });

const loaderMasterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Loader name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Loader mobile number is required'],
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

loaderMasterSchema.index({ name: 1, mobile: 1 }, { unique: true });

const driverMasterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Driver mobile number is required'],
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

driverMasterSchema.index({ name: 1, mobile: 1 }, { unique: true });

const vehicleMasterSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      required: [true, 'Vehicle type is required'],
      trim: true,
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    ownerName: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const AreaMaster = mongoose.model('AreaMaster', areaMasterSchema);
const ShopMaster = mongoose.model('ShopMaster', shopMasterSchema);
const LoaderMaster = mongoose.model('LoaderMaster', loaderMasterSchema);
const DriverMaster = mongoose.model('DriverMaster', driverMasterSchema);
const VehicleMaster = mongoose.model('VehicleMaster', vehicleMasterSchema);

module.exports = {
  AreaMaster,
  ShopMaster,
  LoaderMaster,
  DriverMaster,
  VehicleMaster,
};
