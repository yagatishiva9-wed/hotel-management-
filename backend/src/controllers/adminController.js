const { User, Staff } = require('../models');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const { getOrCreateSettings } = require('../utils/sequences');

const getAllStaff = async (_req, res, next) => {
  try {
    const staff = await Staff.find()
      .populate('user', 'name email phone role isActive address')
      .sort({ createdAt: -1 });
    return sendSuccess(res, staff, 'Staff list retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const createStaff = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      employeeId,
      department,
      shift,
      salary,
      emergencyContact,
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return next(new AppError('A user with this email already exists.', 409));
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password || 'Password@123',
      phone: phone || '',
      role,
    });

    try {
      const staff = await Staff.create({
        user: user._id,
        employeeId: employeeId.trim(),
        role,
        department: department.trim(),
        shift: shift || 'Morning',
        salary: Number(salary || 0),
        emergencyContact: emergencyContact || '',
      });

      const populated = await Staff.findById(staff._id).populate(
        'user',
        'name email phone role isActive'
      );
      return sendSuccess(res, populated, 'Staff member created successfully', 201);
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }
  } catch (err) {
    next(err);
  }
};

const updateStaff = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return next(new AppError('Staff record not found.', 404));
    }

    const { name, phone, role, department, shift, salary, status, isActive, emergencyContact } =
      req.body;

    if (role) staff.role = role;
    if (department) staff.department = department;
    if (shift) staff.shift = shift;
    if (salary !== undefined) staff.salary = Number(salary);
    if (status) staff.status = status;
    if (emergencyContact !== undefined) staff.emergencyContact = emergencyContact;
    await staff.save();

    const userUpdates = {};
    if (name !== undefined) userUpdates.name = name;
    if (phone !== undefined) userUpdates.phone = phone;
    if (role !== undefined) userUpdates.role = role;
    if (isActive !== undefined) userUpdates.isActive = isActive;

    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(staff.user, userUpdates);
    }

    const populated = await Staff.findById(staff._id).populate(
      'user',
      'name email phone role isActive'
    );
    return sendSuccess(res, populated, 'Staff member updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteStaff = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return next(new AppError('Staff record not found.', 404));
    }
    if (String(staff.user) === String(req.user._id)) {
      return next(new AppError('You cannot delete your own admin account.', 400));
    }

    await Staff.findByIdAndDelete(staff._id);
    await User.findByIdAndDelete(staff.user);

    return sendSuccess(res, null, 'Staff member removed successfully');
  } catch (err) {
    next(err);
  }
};

const getCustomers = async (_req, res, next) => {
  try {
    const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
    return sendSuccess(res, customers, 'Customers retrieved successfully');
  } catch (err) {
    next(err);
  }
};

const toggleCustomerStatus = async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
    if (!customer) {
      return next(new AppError('Customer not found.', 404));
    }
    customer.isActive =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : !customer.isActive;
    await customer.save();
    return sendSuccess(res, customer, 'Customer account status updated');
  } catch (err) {
    next(err);
  }
};

const getSettings = async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return sendSuccess(res, settings, 'Platform settings retrieved');
  } catch (err) {
    next(err);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const { taxRate, cancellationCutoffHours, coupons } = req.body;

    if (taxRate !== undefined) settings.taxRate = Number(taxRate);
    if (cancellationCutoffHours !== undefined) {
      settings.cancellationCutoffHours = Number(cancellationCutoffHours);
    }
    if (Array.isArray(coupons)) {
      settings.coupons = coupons.map((c) => ({
        code: String(c.code).trim().toUpperCase(),
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minOrderAmount: Number(c.minOrderAmount || 0),
        maxDiscountAmount: Number(c.maxDiscountAmount || 0),
        isActive: c.isActive !== undefined ? Boolean(c.isActive) : true,
      }));
    }

    await settings.save();
    return sendSuccess(res, settings, 'Settings updated successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllStaff,
  createStaff,
  updateStaff,
  deleteStaff,
  getCustomers,
  toggleCustomerStatus,
  getSettings,
  updateSettings,
};
