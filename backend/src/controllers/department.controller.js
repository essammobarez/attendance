const prisma = require('../config/database');
const { paginate, paginationResponse } = require('../utils/helpers');

// Get all departments
const getAllDepartments = async (req, res) => {
  try {
    const { page, limit, search, includeStats } = req.query;

    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    } : {};

    if (page && limit) {
      const [departments, total] = await Promise.all([
        prisma.department.findMany({
          where,
          include: {
            _count: includeStats === 'true' ? { select: { employees: true } } : undefined
          },
          orderBy: { name: 'asc' },
          ...paginate(page, limit)
        }),
        prisma.department.count({ where })
      ]);

      return res.json({
        success: true,
        ...paginationResponse(departments, total, page, limit)
      });
    }

    // Return all departments without pagination
    const departments = await prisma.department.findMany({
      where,
      include: {
        _count: { select: { employees: true } }
      },
      orderBy: { name: 'asc' }
    });

    res.json({
      success: true,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get departments',
      error: error.message
    });
  }
};

// Get single department
const getDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        employees: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            position: true,
            avatar: true
          }
        },
        _count: {
          select: { employees: true }
        }
      }
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    res.json({
      success: true,
      data: department
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get department',
      error: error.message
    });
  }
};

// Create department
const createDepartment = async (req, res) => {
  try {
    const { name, description, managerId } = req.body;

    // Check if department name exists
    const existing = await prisma.department.findUnique({ where: { name } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Department name already exists'
      });
    }

    const department = await prisma.department.create({
      data: {
        name,
        description,
        managerId
      }
    });

    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: department
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create department',
      error: error.message
    });
  }
};

// Update department
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, managerId } = req.body;

    const department = await prisma.department.findUnique({ where: { id } });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    // Check name uniqueness if changed
    if (name && name !== department.name) {
      const existing = await prisma.department.findUnique({ where: { name } });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Department name already exists'
        });
      }
    }

    const updatedDepartment = await prisma.department.update({
      where: { id },
      data: {
        name,
        description,
        managerId
      }
    });

    res.json({
      success: true,
      message: 'Department updated successfully',
      data: updatedDepartment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update department',
      error: error.message
    });
  }
};

// Delete department
const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await prisma.department.findUnique({
      where: { id },
      include: { _count: { select: { employees: true } } }
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found'
      });
    }

    if (department._count.employees > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete department with employees. Move employees first.'
      });
    }

    await prisma.department.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Department deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete department',
      error: error.message
    });
  }
};

module.exports = {
  getAllDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment
};

