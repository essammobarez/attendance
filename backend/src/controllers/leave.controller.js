const prisma = require('../config/database');
const { paginate, paginationResponse } = require('../utils/helpers');

// Request leave
const requestLeave = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const { type, startDate, endDate, reason } = req.body;

    // Check for overlapping leave requests
    const existingRequest = await prisma.leaveRequest.findFirst({
      where: {
        employeeId,
        status: { in: ['PENDING', 'APPROVED'] },
        OR: [
          {
            startDate: { lte: new Date(endDate) },
            endDate: { gte: new Date(startDate) }
          }
        ]
      }
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'You have an overlapping leave request for these dates'
      });
    }

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        employeeId,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason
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

    // Create notification for HR/Manager
    await prisma.notification.createMany({
      data: [
        {
          userId: req.user.id,
          title: 'Leave Request Submitted',
          message: `Your ${type.toLowerCase()} leave request from ${startDate} to ${endDate} has been submitted.`,
          type: 'LEAVE'
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully',
      data: leaveRequest
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to submit leave request',
      error: error.message
    });
  }
};

// Get my leave requests
const getMyLeaves = async (req, res) => {
  try {
    const employeeId = req.user.employee.id;
    const { page = 1, limit = 10, status, year } = req.query;

    const where = { employeeId };
    
    if (status) {
      where.status = status;
    }
    
    if (year) {
      where.startDate = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`)
      };
    }

    const [leaves, total] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...paginate(page, limit)
      }),
      prisma.leaveRequest.count({ where })
    ]);

    res.json({
      success: true,
      ...paginationResponse(leaves, total, page, limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get leave requests',
      error: error.message
    });
  }
};

// Get all leave requests (Admin/HR/Manager)
const getAllLeaves = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type, departmentId, employeeId } = req.query;

    const where = {};
    
    if (status) where.status = status;
    if (type) where.type = type;
    if (employeeId) where.employeeId = employeeId;
    if (departmentId) {
      where.employee = { departmentId };
    }

    const [leaves, total] = await Promise.all([
      prisma.leaveRequest.findMany({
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
        orderBy: { createdAt: 'desc' },
        ...paginate(page, limit)
      }),
      prisma.leaveRequest.count({ where })
    ]);

    res.json({
      success: true,
      ...paginationResponse(leaves, total, page, limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get leave requests',
      error: error.message
    });
  }
};

// Approve/Reject leave request
const updateLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: { include: { user: true } } }
    });

    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    if (leaveRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Leave request has already been processed'
      });
    }

    const updatedLeave = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        approvedBy: req.user.id,
        approvedAt: new Date()
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // If approved, mark attendance as ON_LEAVE for those days
    if (status === 'APPROVED') {
      const startDate = new Date(leaveRequest.startDate);
      const endDate = new Date(leaveRequest.endDate);
      
      const dates = [];
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d));
      }

      // Create attendance records for leave days
      await Promise.all(
        dates.map(date =>
          prisma.attendance.upsert({
            where: {
              employeeId_date: {
                employeeId: leaveRequest.employeeId,
                date
              }
            },
            update: { status: 'ON_LEAVE' },
            create: {
              employeeId: leaveRequest.employeeId,
              date,
              status: 'ON_LEAVE'
            }
          })
        )
      );
    }

    // Send notification to employee
    await prisma.notification.create({
      data: {
        userId: leaveRequest.employee.user.id,
        title: `Leave Request ${status}`,
        message: `Your ${leaveRequest.type.toLowerCase()} leave request has been ${status.toLowerCase()}.${reason ? ` Reason: ${reason}` : ''}`,
        type: 'LEAVE'
      }
    });

    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()}`,
      data: updatedLeave
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update leave request',
      error: error.message
    });
  }
};

// Cancel leave request
const cancelLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const employeeId = req.user.employee.id;

    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id }
    });

    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    // Only owner can cancel, and only if pending
    if (leaveRequest.employeeId !== employeeId) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own leave requests'
      });
    }

    if (leaveRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Only pending requests can be cancelled'
      });
    }

    const updatedLeave = await prisma.leaveRequest.update({
      where: { id },
      data: { status: 'CANCELLED' }
    });

    res.json({
      success: true,
      message: 'Leave request cancelled',
      data: updatedLeave
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel leave request',
      error: error.message
    });
  }
};

// Get leave balance
const getLeaveBalance = async (req, res) => {
  try {
    const employeeId = req.user.employee?.id || req.query.employeeId;
    const year = req.query.year || new Date().getFullYear();

    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID required'
      });
    }

    // Get approved leaves for the year
    const approvedLeaves = await prisma.leaveRequest.findMany({
      where: {
        employeeId,
        status: 'APPROVED',
        startDate: {
          gte: new Date(`${year}-01-01`),
          lte: new Date(`${year}-12-31`)
        }
      }
    });

    // Calculate days used by type
    const leaveBalance = {
      ANNUAL: { total: 21, used: 0 },
      SICK: { total: 10, used: 0 },
      PERSONAL: { total: 5, used: 0 },
      EMERGENCY: { total: 3, used: 0 },
      MATERNITY: { total: 90, used: 0 },
      PATERNITY: { total: 5, used: 0 },
      UNPAID: { total: 30, used: 0 }
    };

    approvedLeaves.forEach(leave => {
      const days = Math.ceil(
        (new Date(leave.endDate) - new Date(leave.startDate)) / (1000 * 60 * 60 * 24)
      ) + 1;
      
      if (leaveBalance[leave.type]) {
        leaveBalance[leave.type].used += days;
      }
    });

    // Calculate remaining
    Object.keys(leaveBalance).forEach(type => {
      leaveBalance[type].remaining = Math.max(
        0,
        leaveBalance[type].total - leaveBalance[type].used
      );
    });

    res.json({
      success: true,
      data: {
        year,
        balance: leaveBalance
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get leave balance',
      error: error.message
    });
  }
};

module.exports = {
  requestLeave,
  getMyLeaves,
  getAllLeaves,
  updateLeaveStatus,
  cancelLeave,
  getLeaveBalance
};

