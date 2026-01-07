const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create departments
  const departments = await Promise.all([
    prisma.department.upsert({
      where: { name: 'Engineering' },
      update: {},
      create: { name: 'Engineering', description: 'Software Development Team' }
    }),
    prisma.department.upsert({
      where: { name: 'Human Resources' },
      update: {},
      create: { name: 'Human Resources', description: 'HR & People Operations' }
    }),
    prisma.department.upsert({
      where: { name: 'Marketing' },
      update: {},
      create: { name: 'Marketing', description: 'Marketing & Communications' }
    }),
    prisma.department.upsert({
      where: { name: 'Sales' },
      update: {},
      create: { name: 'Sales', description: 'Sales & Business Development' }
    }),
    prisma.department.upsert({
      where: { name: 'Finance' },
      update: {},
      create: { name: 'Finance', description: 'Finance & Accounting' }
    })
  ]);

  console.log('✅ Departments created');

  // Hash password
  const hashedPassword = await bcrypt.hash('password123', 12);

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: {
      email: 'admin@company.com',
      password: hashedPassword,
      role: 'ADMIN',
      employee: {
        create: {
          employeeCode: 'ADM001',
          firstName: 'System',
          lastName: 'Admin',
          phone: '+1234567890',
          position: 'System Administrator',
          departmentId: departments[1].id, // HR
          hireDate: new Date('2020-01-01')
        }
      }
    }
  });

  // Create HR Manager
  const hrManager = await prisma.user.upsert({
    where: { email: 'hr@company.com' },
    update: {},
    create: {
      email: 'hr@company.com',
      password: hashedPassword,
      role: 'HR_MANAGER',
      employee: {
        create: {
          employeeCode: 'HR001',
          firstName: 'Sarah',
          lastName: 'Johnson',
          phone: '+1234567891',
          position: 'HR Manager',
          departmentId: departments[1].id,
          hireDate: new Date('2021-03-15')
        }
      }
    }
  });

  // Create Department Manager
  const manager = await prisma.user.upsert({
    where: { email: 'manager@company.com' },
    update: {},
    create: {
      email: 'manager@company.com',
      password: hashedPassword,
      role: 'MANAGER',
      employee: {
        create: {
          employeeCode: 'MGR001',
          firstName: 'John',
          lastName: 'Smith',
          phone: '+1234567892',
          position: 'Engineering Manager',
          departmentId: departments[0].id, // Engineering
          hireDate: new Date('2021-06-01')
        }
      }
    }
  });

  // Create regular employees
  const employees = [
    { email: 'ahmed@company.com', firstName: 'Ahmed', lastName: 'Hassan', code: 'EMP001', position: 'Senior Developer', deptIndex: 0 },
    { email: 'fatima@company.com', firstName: 'Fatima', lastName: 'Ali', code: 'EMP002', position: 'UI/UX Designer', deptIndex: 0 },
    { email: 'omar@company.com', firstName: 'Omar', lastName: 'Mahmoud', code: 'EMP003', position: 'Backend Developer', deptIndex: 0 },
    { email: 'layla@company.com', firstName: 'Layla', lastName: 'Ibrahim', code: 'EMP004', position: 'Marketing Specialist', deptIndex: 2 },
    { email: 'youssef@company.com', firstName: 'Youssef', lastName: 'Khaled', code: 'EMP005', position: 'Sales Representative', deptIndex: 3 },
    { email: 'mona@company.com', firstName: 'Mona', lastName: 'Samir', code: 'EMP006', position: 'Accountant', deptIndex: 4 }
  ];

  for (const emp of employees) {
    await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        email: emp.email,
        password: hashedPassword,
        role: 'EMPLOYEE',
        employee: {
          create: {
            employeeCode: emp.code,
            firstName: emp.firstName,
            lastName: emp.lastName,
            position: emp.position,
            departmentId: departments[emp.deptIndex].id,
            hireDate: new Date('2022-01-01')
          }
        }
      }
    });
  }

  console.log('✅ Users and employees created');

  // Create some sample attendance records for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allEmployees = await prisma.employee.findMany();
  
  for (const employee of allEmployees.slice(0, 5)) {
    const checkIn = new Date(today);
    checkIn.setHours(8, 30 + Math.floor(Math.random() * 60), 0, 0);

    await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: today
        }
      },
      update: {},
      create: {
        employeeId: employee.id,
        date: today,
        checkIn: checkIn,
        status: checkIn.getHours() >= 9 ? 'LATE' : 'PRESENT'
      }
    });
  }

  console.log('✅ Sample attendance records created');

  // Create holidays
  const holidays = [
    { name: 'New Year', date: new Date('2026-01-01') },
    { name: 'Spring Festival', date: new Date('2026-04-25') },
    { name: 'Labour Day', date: new Date('2026-05-01') },
    { name: 'Revolution Day', date: new Date('2026-07-23') },
    { name: 'Eid Al-Fitr', date: new Date('2026-03-30') },
    { name: 'Eid Al-Adha', date: new Date('2026-06-07') }
  ];

  for (const holiday of holidays) {
    await prisma.holiday.upsert({
      where: { id: holiday.name.toLowerCase().replace(/\s/g, '-') },
      update: {},
      create: holiday
    });
  }

  console.log('✅ Holidays created');

  console.log(`
  ✨ Database seeded successfully!
  
  📧 Test Accounts:
  ==================
  Admin:    admin@company.com    / password123
  HR:       hr@company.com       / password123
  Manager:  manager@company.com  / password123
  Employee: ahmed@company.com    / password123
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

