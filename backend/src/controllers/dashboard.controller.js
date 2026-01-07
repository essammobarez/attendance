const prisma = require('../config/database');
const { formatDate, getDayBounds, getMonthBounds } = require('../utils/helpers');

// Get dashboard overview stats
const getDashboardStats = async (req, res) => {
  try {
    const today = formatDate(new Date());
    const { start: todayStart, end: todayEnd } = getDayBounds(new Date());

    // Get counts in parallel
    const [
      totalEmployees,
      activeEmployees,
      todayAttendance,
      pendingLeaves,
      todayPresent,
      todayLate,
      todayAbsent,
      departmentCount
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: 'ACTIVE' } }),
      prisma.attendance.count({
        where: { date: new Date(today) }
      }),
      prisma.leaveRequest.count({
        where: { status: 'PENDING' }
      }),
      prisma.attendance.count({
        where: { date: new Date(today), status: 'PRESENT' }
      }),
      prisma.attendance.count({
        where: { date: new Date(today), status: 'LATE' }
      }),
      prisma.attendance.count({
        where: { date: new Date(today), status: 'ABSENT' }
      }),
      prisma.department.count()
    ]);

    // Calculate attendance rate
    const attendanceRate = activeEmployees > 0 
      ? Math.round(((todayPresent + todayLate) / activeEmployees) * 100) 
      : 0;

    res.json({
      success: true,
      data: {
        overview: {
          totalEmployees,
          activeEmployees,
          departmentCount,
          attendanceRate: `${attendanceRate}%`
        },
        todayStats: {
          present: todayPresent,
          late: todayLate,
          absent: activeEmployees - (todayPresent + todayLate),
          onLeave: todayAbsent
        },
        pendingActions: {
          leaveRequests: pendingLeaves
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard stats',
      error: error.message
    });
  }
};

// Get recent activities
const getRecentActivities = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const [recentAttendance, recentLeaves] = await Promise.all([
      prisma.attendance.findMany({
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              avatar: true
            }
          }
        }
      }),
      prisma.leaveRequest.findMany({
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              avatar: true
            }
          }
        }
      })
    ]);

    // Combine and sort by date
    const activities = [
      ...recentAttendance.map(a => ({
        type: 'ATTENDANCE',
        action: a.checkOut ? 'check_out' : 'check_in',
        employee: a.employee,
        timestamp: a.checkOut || a.checkIn,
        details: { status: a.status }
      })),
      ...recentLeaves.map(l => ({
        type: 'LEAVE',
        action: l.status === 'PENDING' ? 'request' : l.status.toLowerCase(),
        employee: l.employee,
        timestamp: l.createdAt,
        details: { leaveType: l.type, status: l.status }
      }))
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, parseInt(limit));

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get recent activities',
      error: error.message
    });
  }
};

// Get attendance chart data
const getAttendanceChart = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const data = [];

    for (let i = parseInt(days) - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const formattedDate = formatDate(date);

      const [present, late, absent] = await Promise.all([
        prisma.attendance.count({
          where: { date: new Date(formattedDate), status: 'PRESENT' }
        }),
        prisma.attendance.count({
          where: { date: new Date(formattedDate), status: 'LATE' }
        }),
        prisma.attendance.count({
          where: { date: new Date(formattedDate), status: 'ABSENT' }
        })
      ]);

      data.push({
        date: formattedDate,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        present,
        late,
        absent
      });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get chart data',
      error: error.message
    });
  }
};

// Get department attendance stats
const getDepartmentStats = async (req, res) => {
  try {
    const today = formatDate(new Date());

    const departments = await prisma.department.findMany({
      include: {
        employees: {
          where: { status: 'ACTIVE' },
          include: {
            attendances: {
              where: { date: new Date(today) },
              take: 1
            }
          }
        }
      }
    });

    const stats = departments.map(dept => {
      const totalEmployees = dept.employees.length;
      const presentEmployees = dept.employees.filter(
        emp => emp.attendances.length > 0 && 
        ['PRESENT', 'LATE'].includes(emp.attendances[0].status)
      ).length;

      return {
        id: dept.id,
        name: dept.name,
        totalEmployees,
        presentEmployees,
        attendanceRate: totalEmployees > 0 
          ? Math.round((presentEmployees / totalEmployees) * 100) 
          : 0
      };
    });

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get department stats',
      error: error.message
    });
  }
};

// Get monthly summary
const getMonthlySummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetMonth = parseInt(month) || new Date().getMonth() + 1;
    const targetYear = parseInt(year) || new Date().getFullYear();
    const { start, end } = getMonthBounds(targetYear, targetMonth);

    const [
      totalWorkDays,
      totalAttendance,
      leavesApproved,
      avgWorkHours
    ] = await Promise.all([
      // Count work days (excluding weekends - this is simplified)
      prisma.attendance.groupBy({
        by: ['date'],
        where: { date: { gte: start, lte: end } }
      }),
      prisma.attendance.count({
        where: {
          date: { gte: start, lte: end },
          status: { in: ['PRESENT', 'LATE'] }
        }
      }),
      prisma.leaveRequest.count({
        where: {
          status: 'APPROVED',
          startDate: { gte: start, lte: end }
        }
      }),
      prisma.attendance.aggregate({
        where: {
          date: { gte: start, lte: end },
          workHours: { not: null }
        },
        _avg: { workHours: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        month: targetMonth,
        year: targetYear,
        workDays: totalWorkDays.length,
        totalAttendance,
        leavesApproved,
        avgWorkHours: avgWorkHours._avg.workHours?.toFixed(2) || '0.00'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get monthly summary',
      error: error.message
    });
  }
};

module.exports = {
  getDashboardStats,
  getRecentActivities,
  getAttendanceChart,
  getDepartmentStats,
  getMonthlySummary
};

