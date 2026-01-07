const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get settings
const getSettings = async (req, res) => {
  try {
    let settings = await prisma.settings.findFirst();
    
    // If no settings exist, create default settings
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          companyName: 'Company Name',
          workStartTime: '09:00',
          workEndTime: '17:00',
          gracePeriod: 15,
          dailyWorkHours: 8,
          weeklyWorkDays: 5,
          weekendDays: '5,6',
          overtimeEnabled: true,
          overtimeRate: 1.5,
          autoAbsentMark: true,
          autoAbsentTime: '12:00'
        }
      });
    }
    
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get settings',
      error: error.message
    });
  }
};

// Update settings
const updateSettings = async (req, res) => {
  try {
    const {
      companyName,
      workStartTime,
      workEndTime,
      gracePeriod,
      dailyWorkHours,
      weeklyWorkDays,
      weekendDays,
      overtimeEnabled,
      overtimeRate,
      autoAbsentMark,
      autoAbsentTime
    } = req.body;

    // Find existing settings or create new
    let settings = await prisma.settings.findFirst();
    
    const updateData = {};
    if (companyName !== undefined) updateData.companyName = companyName;
    if (workStartTime !== undefined) updateData.workStartTime = workStartTime;
    if (workEndTime !== undefined) updateData.workEndTime = workEndTime;
    if (gracePeriod !== undefined) updateData.gracePeriod = parseInt(gracePeriod);
    if (dailyWorkHours !== undefined) updateData.dailyWorkHours = parseFloat(dailyWorkHours);
    if (weeklyWorkDays !== undefined) updateData.weeklyWorkDays = parseInt(weeklyWorkDays);
    if (weekendDays !== undefined) updateData.weekendDays = weekendDays;
    if (overtimeEnabled !== undefined) updateData.overtimeEnabled = overtimeEnabled;
    if (overtimeRate !== undefined) updateData.overtimeRate = parseFloat(overtimeRate);
    if (autoAbsentMark !== undefined) updateData.autoAbsentMark = autoAbsentMark;
    if (autoAbsentTime !== undefined) updateData.autoAbsentTime = autoAbsentTime;

    if (settings) {
      settings = await prisma.settings.update({
        where: { id: settings.id },
        data: updateData
      });
    } else {
      settings = await prisma.settings.create({
        data: {
          ...updateData,
          companyName: updateData.companyName || 'Company Name',
          workStartTime: updateData.workStartTime || '09:00',
          workEndTime: updateData.workEndTime || '17:00',
          gracePeriod: updateData.gracePeriod || 15,
          dailyWorkHours: updateData.dailyWorkHours || 8,
          weeklyWorkDays: updateData.weeklyWorkDays || 5,
          weekendDays: updateData.weekendDays || '5,6',
          overtimeEnabled: updateData.overtimeEnabled ?? true,
          overtimeRate: updateData.overtimeRate || 1.5,
          autoAbsentMark: updateData.autoAbsentMark ?? true,
          autoAbsentTime: updateData.autoAbsentTime || '12:00'
        }
      });
    }

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings',
      error: error.message
    });
  }
};

// Get work time settings (public - used by attendance calculations)
const getWorkTimeSettings = async (req, res) => {
  try {
    let settings = await prisma.settings.findFirst();
    
    if (!settings) {
      settings = {
        workStartTime: '09:00',
        workEndTime: '17:00',
        gracePeriod: 15,
        dailyWorkHours: 8
      };
    }
    
    res.json({
      success: true,
      data: {
        workStartTime: settings.workStartTime,
        workEndTime: settings.workEndTime,
        gracePeriod: settings.gracePeriod,
        dailyWorkHours: settings.dailyWorkHours
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get work time settings',
      error: error.message
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getWorkTimeSettings
};

