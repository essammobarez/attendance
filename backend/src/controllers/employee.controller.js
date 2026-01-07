const prisma = require('../config/database');
const { hashPassword, generateEmployeeCode, paginate, paginationResponse } = require('../utils/helpers');

// Get all employees
const getAllEmployees = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, departmentId, status } = req.query;

    const where = {};
    
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } }
      ];
    }
    
    if (departmentId) {
      where.departmentId = departmentId;
    }
    
    if (status) {
      where.status = status;
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: {
          user: {
            select: { email: true, role: true }
          },
          department: {
            select: { id: true, name: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        ...paginate(page, limit)
      }),
      prisma.employee.count({ where })
    ]);

    res.json({
      success: true,
      ...paginationResponse(employees, total, page, limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get employees',
      error: error.message
    });
  }
};

// Get single employee
const getEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        user: {
          select: { email: true, role: true, createdAt: true }
        },
        department: true,
        attendances: {
          take: 10,
          orderBy: { date: 'desc' }
        },
        leaveRequests: {
          take: 5,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    res.json({
      success: true,
      data: employee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get employee',
      error: error.message
    });
  }
};

// Create new employee
const createEmployee = async (req, res) => {
  try {
    const {
      email,
      password,
      role,
      firstName,
      lastName,
      phone,
      birthDate,
      position,
      departmentId,
      salary,
      hireDate
    } = req.body;

    // Check if email exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Generate employee code
    const employeeCount = await prisma.employee.count();
    const employeeCode = generateEmployeeCode('EMP', employeeCount + 1);

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user and employee
    const employee = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: role || 'EMPLOYEE',
        employee: {
          create: {
            employeeCode,
            firstName,
            lastName,
            phone,
            birthDate: birthDate ? new Date(birthDate) : null,
            position,
            departmentId,
            salary: salary ? parseFloat(salary) : null,
            hireDate: hireDate ? new Date(hireDate) : new Date()
          }
        }
      },
      include: {
        employee: {
          include: { department: true }
        }
      }
    });

    // Remove password from response
    const { password: _, ...employeeWithoutPassword } = employee;

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: employeeWithoutPassword
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create employee',
      error: error.message
    });
  }
};

// Update employee
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      firstName,
      lastName,
      phone,
      birthDate,
      hireDate,
      position,
      departmentId,
      salary,
      status,
      role,
      email,
      password
    } = req.body;

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Build update data, filtering out undefined/invalid values
    const updateData = {};
    const userUpdateData = {};
    
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (phone !== undefined) updateData.phone = phone || null;
    if (birthDate) updateData.birthDate = new Date(birthDate);
    if (hireDate) updateData.hireDate = new Date(hireDate);
    if (position !== undefined) updateData.position = position;
    if (departmentId !== undefined) {
      updateData.department = { connect: { id: departmentId } };
    }
    if (salary !== undefined && salary !== '' && !isNaN(parseFloat(salary))) {
      updateData.salary = parseFloat(salary);
    }
    if (status !== undefined) updateData.status = status;
    
    // Handle user updates (role, email, password)
    if (role) userUpdateData.role = role;
    if (email && email !== employee.user.email) {
      // Check if email is already in use
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser && existingUser.id !== employee.userId) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use'
        });
      }
      userUpdateData.email = email;
    }
    if (password && password.length >= 6) {
      userUpdateData.password = await hashPassword(password);
    }
    
    // Only add user update if there are changes
    if (Object.keys(userUpdateData).length > 0) {
      updateData.user = { update: userUpdateData };
    }

    // Update employee
    const updatedEmployee = await prisma.employee.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { email: true, role: true }
        },
        department: true
      }
    });

    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: updatedEmployee
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update employee',
      error: error.message
    });
  }
};

// Delete employee (soft delete - set status to TERMINATED)
const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await prisma.employee.findUnique({ where: { id } });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Soft delete
    await prisma.employee.update({
      where: { id },
      data: { status: 'TERMINATED' }
    });

    res.json({
      success: true,
      message: 'Employee deactivated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete employee',
      error: error.message
    });
  }
};

// Get employee statistics
const getEmployeeStats = async (req, res) => {
  try {
    const [
      totalEmployees,
      activeEmployees,
      departmentStats,
      recentHires
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: 'ACTIVE' } }),
      prisma.employee.groupBy({
        by: ['departmentId'],
        _count: true,
        where: { status: 'ACTIVE' }
      }),
      prisma.employee.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { hireDate: 'desc' },
        take: 5,
        include: {
          department: { select: { name: true } }
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees: totalEmployees - activeEmployees,
        departmentStats,
        recentHires
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get statistics',
      error: error.message
    });
  }
};

module.exports = {
  getAllEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeStats
};

