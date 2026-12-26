const mongoose = require('mongoose');
const { generateUserId } = require('../utils/idGenerator');

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      default: generateUserId,
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      required: [true, 'Email ID is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'operator'],
      default: 'operator',
    },
  },
  {
    timestamps: { createdAt: 'createdDate', updatedAt: 'updatedDate' },
  }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    userId: this.userId,
    name: this.name,
    email: this.email,
    role: this.role,
    createdDate: this.createdDate,
  };
};

module.exports = mongoose.model('User', userSchema);

