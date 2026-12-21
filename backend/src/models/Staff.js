const mongoose = require('mongoose');

const STAFF_ROLES = ['admin', 'restaurant_manager', 'receptionist', 'kitchen_staff'];
const STAFF_STATUSES = ['active', 'on_leave', 'inactive'];

const staffSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
    },
    role: {
      type: String,
      enum: STAFF_ROLES,
      required: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    shift: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Night', 'Flexible'],
      default: 'Morning',
    },
    salary: {
      type: Number,
      min: [0, 'Salary cannot be negative'],
      default: 0,
    },
    hireDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: STAFF_STATUSES,
      default: 'active',
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

staffSchema.index({ role: 1, status: 1 });

module.exports = {
  Staff: mongoose.model('Staff', staffSchema),
  STAFF_ROLES,
  STAFF_STATUSES,
};
