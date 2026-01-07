const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Hash password
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

// Compare passwords
const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

// Generate JWT Token
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Generate employee code
const generateEmployeeCode = (departmentCode = 'EMP', sequence = 1) => {
  const year = new Date().getFullYear().toString().slice(-2);
  const paddedSequence = sequence.toString().padStart(4, '0');
  return `${departmentCode}${year}${paddedSequence}`;
};

// Calculate work hours between two dates
const calculateWorkHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const diffMs = new Date(checkOut) - new Date(checkIn);
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100; // Round to 2 decimal places
};

// Calculate overtime (assuming 8 hours standard workday)
const calculateOvertime = (workHours, standardHours = 8) => {
  if (workHours <= standardHours) return 0;
  return Math.round((workHours - standardHours) * 100) / 100;
};

// Format date to YYYY-MM-DD
const formatDate = (date) => {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

// Get start and end of day
const getDayBounds = (date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  
  return { start, end };
};

// Get start and end of month
const getMonthBounds = (year, month) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
};

// Check if date is weekend (Friday and Saturday in Middle East, Saturday and Sunday elsewhere)
const isWeekend = (date, weekendDays = [5, 6]) => {
  const day = new Date(date).getDay();
  return weekendDays.includes(day);
};

// Paginate results
const paginate = (page = 1, limit = 10) => {
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 10;
  const skip = (pageNum - 1) * limitNum;
  return { skip, take: limitNum };
};

// Create pagination response
const paginationResponse = (data, total, page, limit) => {
  return {
    data,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total
    }
  };
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  generateEmployeeCode,
  calculateWorkHours,
  calculateOvertime,
  formatDate,
  getDayBounds,
  getMonthBounds,
  isWeekend,
  paginate,
  paginationResponse
};

