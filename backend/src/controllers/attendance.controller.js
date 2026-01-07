const prisma = require('../config/database');
const { calculateWorkHours, calculateOvertime, formatDate, getDayBounds, getMonthBounds, paginate, paginationResponse } = require('../utils/helpers');

// Helper function to get work time settings
const getWorkSettings = async () => {
  const settings = await prisma.settings.findFirst();
  return settings || {
    workStartTime: '09:00',
    workEndTime: '17:00',
    gracePeriod: 15,
    dailyWorkHours: 8
  };
};

// Helper function to check if late based on settings
const isEmployeeLate = (checkInTime, workStartTime, gracePeriod) => {
  const [hours, minutes] = workStartTime.split(':').map(Number);
  const today = formatDate(checkInTime);
  const startTime = new Date(today);
  startTime.setHours(hours, minutes + gracePeriod, 0, 0); // Add grace period
  return checkInTime > startTime;
};

// تسجيل الحضور (Check-in)
const checkIn = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const { latitude, longitude, notes } = req.body;
    const today = formatDate(new Date());

    // Check if already checked in today
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(today)
        }
      }
    });

    if (existingAttendance && existingAttendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Already checked in today',
        data: existingAttendance
      });
    }

    const now = new Date();
    
    // Get work settings and determine if late
    const settings = await getWorkSettings();
    const isLate = isEmployeeLate(now, settings.workStartTime, settings.gracePeriod);

    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(today)
        }
      },
      update: {
        checkIn: now,
        checkInLat: latitude,
        checkInLng: longitude,
        status: isLate ? 'LATE' : 'PRESENT',
        notes
      },
      create: {
        employeeId,
        date: new Date(today),
        checkIn: now,
        checkInLat: latitude,
        checkInLng: longitude,
        status: isLate ? 'LATE' : 'PRESENT',
        notes
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: isLate ? 'Checked in (Late)' : 'Checked in successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Check-in failed',
      error: error.message
    });
  }
};

// تسجيل الانصراف (Check-out)
const checkOut = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const { latitude, longitude, notes } = req.body;
    const today = formatDate(new Date());

    // Find today's attendance
    const attendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(today)
        }
      }
    });

    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'You need to check in first'
      });
    }

    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Already checked out today',
        data: attendance
      });
    }

    const now = new Date();
    const workHours = calculateWorkHours(attendance.checkIn, now);
    const overtime = calculateOvertime(workHours);

    // Determine if early leave (before 5 PM)
    const endTime = new Date(today);
    endTime.setHours(17, 0, 0, 0);
    const isEarlyLeave = now < endTime && workHours < 8;

    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        checkOut: now,
        checkOutLat: latitude,
        checkOutLng: longitude,
        workHours,
        overtime,
        status: isEarlyLeave ? 'EARLY_LEAVE' : attendance.status,
        notes: notes ? `${attendance.notes || ''} | ${notes}` : attendance.notes
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: `Checked out successfully. Work hours: ${workHours.toFixed(2)}`,
      data: updatedAttendance
    });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({
      success: false,
      message: 'Check-out failed',
      error: error.message
    });
  }
};

// Get today's attendance status
const getTodayStatus = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const today = formatDate(new Date());

    const attendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(today)
        }
      }
    });

    res.json({
      success: true,
      data: {
        date: today,
        attendance,
        canCheckIn: !attendance || !attendance.checkIn,
        canCheckOut: attendance && attendance.checkIn && !attendance.checkOut
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get status',
      error: error.message
    });
  }
};

// Get my attendance history
const getMyAttendance = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const { page = 1, limit = 10, month, year } = req.query;

    let dateFilter = {};
    if (month && year) {
      const { start, end } = getMonthBounds(parseInt(year), parseInt(month));
      dateFilter = {
        date: {
          gte: start,
          lte: end
        }
      };
    }

    const [attendances, total] = await Promise.all([
      prisma.attendance.findMany({
        where: {
          employeeId,
          ...dateFilter
        },
        orderBy: { date: 'desc' },
        ...paginate(page, limit)
      }),
      prisma.attendance.count({
        where: {
          employeeId,
          ...dateFilter
        }
      })
    ]);

    res.json({
      success: true,
      ...paginationResponse(attendances, total, page, limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get attendance history',
      error: error.message
    });
  }
};

// Get all employees attendance (Admin/HR)
const getAllAttendance = async (req, res) => {
  try {
    const { page = 1, limit = 20, date, departmentId, status } = req.query;

    const where = {};
    
    if (date) {
      where.date = new Date(date);
    }
    
    if (departmentId) {
      where.employee = { departmentId };
    }
    
    if (status) {
      where.status = status;
    }

    const [attendances, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeCode: true,
              position: true,
              department: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: [{ date: 'desc' }, { checkIn: 'desc' }],
        ...paginate(page, limit)
      }),
      prisma.attendance.count({ where })
    ]);

    res.json({
      success: true,
      ...paginationResponse(attendances, total, page, limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get attendance records',
      error: error.message
    });
  }
};

// Get attendance summary/report
const getAttendanceSummary = async (req, res) => {
  try {
    const { employeeId, month, year } = req.query;
    const targetEmployeeId = employeeId || req.user.employee?.id;

    if (!targetEmployeeId) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID required'
      });
    }

    const targetMonth = parseInt(month) || new Date().getMonth() + 1;
    const targetYear = parseInt(year) || new Date().getFullYear();
    const { start, end } = getMonthBounds(targetYear, targetMonth);

    const attendances = await prisma.attendance.findMany({
      where: {
        employeeId: targetEmployeeId,
        date: { gte: start, lte: end }
      }
    });

    // Calculate summary
    const summary = {
      month: targetMonth,
      year: targetYear,
      totalDays: attendances.length,
      present: attendances.filter(a => a.status === 'PRESENT').length,
      late: attendances.filter(a => a.status === 'LATE').length,
      absent: attendances.filter(a => a.status === 'ABSENT').length,
      earlyLeave: attendances.filter(a => a.status === 'EARLY_LEAVE').length,
      onLeave: attendances.filter(a => a.status === 'ON_LEAVE').length,
      halfDay: attendances.filter(a => a.status === 'HALF_DAY').length,
      totalWorkHours: attendances.reduce((sum, a) => sum + (a.workHours || 0), 0),
      totalOvertime: attendances.reduce((sum, a) => sum + (a.overtime || 0), 0)
    };

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get attendance summary',
      error: error.message
    });
  }
};

// Manual attendance entry (Admin/HR)
const createManualAttendance = async (req, res) => {
  try {
    const { employeeId, date, checkIn, checkOut, status, notes } = req.body;

    const checkInTime = checkIn ? new Date(`${date}T${checkIn}`) : null;
    const checkOutTime = checkOut ? new Date(`${date}T${checkOut}`) : null;
    const workHours = checkInTime && checkOutTime ? calculateWorkHours(checkInTime, checkOutTime) : null;
    const overtime = workHours ? calculateOvertime(workHours) : null;

    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(date)
        }
      },
      update: {
        checkIn: checkInTime,
        checkOut: checkOutTime,
        workHours,
        overtime,
        status,
        notes
      },
      create: {
        employeeId,
        date: new Date(date),
        checkIn: checkInTime,
        checkOut: checkOutTime,
        workHours,
        overtime,
        status,
        notes
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Attendance record saved',
      data: attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create attendance',
      error: error.message
    });
  }
};

// Get all employees attendance for today (Admin/HR)
const getTodayAllAttendance = async (req, res) => {
  try {
    const today = formatDate(new Date());

    const attendances = await prisma.attendance.findMany({
      where: {
        date: new Date(today)
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            department: { select: { name: true } }
          }
        }
      }
    });

    res.json({
      success: true,
      data: attendances
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get today attendance',
      error: error.message
    });
  }
};

// Get all employees attendance for a specific date (Admin/HR)
const getDateAllAttendance = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? formatDate(new Date(date)) : formatDate(new Date());

    const attendances = await prisma.attendance.findMany({
      where: {
        date: new Date(targetDate)
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            department: { select: { name: true } }
          }
        }
      }
    });

    res.json({
      success: true,
      data: attendances,
      date: targetDate
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get attendance for date',
      error: error.message
    });
  }
};

// Admin Check-in for employee
const adminCheckIn = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { date, time } = req.body;
    
    // Use provided date or today
    const targetDate = date ? formatDate(new Date(date)) : formatDate(new Date());
    const isHistorical = targetDate !== formatDate(new Date());

    // Check if already checked in on that date
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(targetDate)
        }
      }
    });

    if (existingAttendance && existingAttendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Employee already checked in on this date'
      });
    }

    // For historical dates, use provided time or default to work start time
    let checkInTime;
    if (isHistorical) {
      const settings = await getWorkSettings();
      const [hours, minutes] = (time || settings.workStartTime).split(':').map(Number);
      checkInTime = new Date(targetDate);
      checkInTime.setHours(hours, minutes, 0, 0);
    } else {
      checkInTime = new Date();
    }
    
    // Get work settings and determine if late
    const settings = await getWorkSettings();
    const isLate = isEmployeeLate(checkInTime, settings.workStartTime, settings.gracePeriod);

    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(targetDate)
        }
      },
      update: {
        checkIn: checkInTime,
        status: isLate ? 'LATE' : 'PRESENT'
      },
      create: {
        employeeId,
        date: new Date(targetDate),
        checkIn: checkInTime,
        status: isLate ? 'LATE' : 'PRESENT'
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: `${attendance.employee.firstName} checked in successfully`,
      data: attendance
    });
  } catch (error) {
    console.error('Admin check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Check-in failed',
      error: error.message
    });
  }
};

// Admin Check-out for employee
const adminCheckOut = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { date, time } = req.body;
    
    // Use provided date or today
    const targetDate = date ? formatDate(new Date(date)) : formatDate(new Date());
    const isHistorical = targetDate !== formatDate(new Date());

    // Find the attendance for that date
    const attendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(targetDate)
        }
      }
    });

    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Employee needs to check in first'
      });
    }

    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Employee already checked out on this date'
      });
    }

    // For historical dates, use provided time or default to work end time
    let checkOutTime;
    if (isHistorical) {
      const settings = await getWorkSettings();
      const [hours, minutes] = (time || settings.workEndTime).split(':').map(Number);
      checkOutTime = new Date(targetDate);
      checkOutTime.setHours(hours, minutes, 0, 0);
    } else {
      checkOutTime = new Date();
    }

    const workHours = calculateWorkHours(attendance.checkIn, checkOutTime);
    const overtime = calculateOvertime(workHours);

    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        checkOut: checkOutTime,
        workHours,
        overtime
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: `${updatedAttendance.employee.firstName} checked out. Work hours: ${workHours.toFixed(2)}`,
      data: updatedAttendance
    });
  } catch (error) {
    console.error('Admin check-out error:', error);
    res.status(500).json({
      success: false,
      message: 'Check-out failed',
      error: error.message
    });
  }
};

// Admin Mark Absent for employee
const adminMarkAbsent = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { date } = req.body;
    
    // Use provided date or today
    const targetDate = date ? formatDate(new Date(date)) : formatDate(new Date());

    // Check if already has attendance record with check-in
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(targetDate)
        }
      }
    });

    if (existingAttendance && existingAttendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Employee already checked in on this date. Cannot mark as absent.'
      });
    }

    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: new Date(targetDate)
        }
      },
      update: {
        status: 'ABSENT',
        notes: 'Marked absent by admin'
      },
      create: {
        employeeId,
        date: new Date(targetDate),
        status: 'ABSENT',
        notes: 'Marked absent by admin'
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeCode: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: `${attendance.employee.firstName} marked as absent`,
      data: attendance
    });
  } catch (error) {
    console.error('Admin mark absent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark absent',
      error: error.message
    });
  }
};

module.exports = {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getAllAttendance,
  getAttendanceSummary,
  createManualAttendance,
  getTodayAllAttendance,
  getDateAllAttendance,
  adminCheckIn,
  adminCheckOut,
  adminMarkAbsent
};

