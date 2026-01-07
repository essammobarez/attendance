# 🕐 HR Attendance System

A comprehensive Human Resources Attendance Management System with Web Dashboard and Mobile Application (iOS & Android).

![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![React](https://img.shields.io/badge/React-18-blue)
![React Native](https://img.shields.io/badge/React_Native-Expo-purple)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue)

## 📋 Features

### 👥 Employee Management
- Complete employee profiles with departments
- Role-based access (Admin, HR Manager, Manager, Employee)
- Employee status tracking (Active, Inactive, On Leave, Terminated)

### ⏰ Attendance Tracking
- Daily check-in/check-out with timestamps
- GPS location recording for verification
- Automatic late detection
- Work hours calculation
- Overtime tracking

### 📅 Leave Management
- Multiple leave types (Annual, Sick, Personal, Emergency, etc.)
- Leave balance tracking
- Request/Approval workflow
- Leave history and reports

### 📊 Reports & Analytics
- Dashboard with real-time statistics
- Department attendance rates
- Monthly summaries
- Exportable reports

### 🔔 Notifications
- Leave request notifications
- Attendance reminders
- System announcements

## 🏗️ Project Structure

```
attendance/
├── backend/           # Node.js + Express API
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── config/
│   └── prisma/        # Database schema & migrations
├── web/               # React Web Application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── utils/
│   └── public/
└── mobile/            # React Native (Expo) App
    ├── src/
    │   ├── screens/
    │   ├── components/
    │   └── services/
    └── assets/
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- npm or yarn
- Expo CLI (for mobile development)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/hr_attendance?schema=public"
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development
WEB_URL=http://localhost:3000
```

4. Run database migrations:
```bash
npm run db:migrate
```

5. Seed the database:
```bash
npm run db:seed
```

6. Start the server:
```bash
npm run dev
```

### Web Application Setup

1. Navigate to web directory:
```bash
cd web
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

### Mobile Application Setup

1. Navigate to mobile directory:
```bash
cd mobile
```

2. Install dependencies:
```bash
npm install
```

3. Update API URL in `src/services/api.js`:
```javascript
const API_URL = 'http://YOUR_COMPUTER_IP:5000/api';
```

4. Start Expo:
```bash
npm start
```

5. Scan QR code with Expo Go app (iOS/Android)

## 👤 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@company.com | password123 |
| HR Manager | hr@company.com | password123 |
| Manager | manager@company.com | password123 |
| Employee | ahmed@company.com | password123 |

## 🔒 API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/profile` - Get profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### Attendance
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance/today` - Today's status
- `GET /api/attendance/my-attendance` - My history
- `GET /api/attendance/all` - All records (Manager+)
- `GET /api/attendance/summary` - Monthly summary

### Leaves
- `POST /api/leaves` - Request leave
- `GET /api/leaves/my-leaves` - My requests
- `GET /api/leaves/balance` - Leave balance
- `GET /api/leaves/all` - All requests (Manager+)
- `PUT /api/leaves/:id/status` - Approve/Reject
- `PUT /api/leaves/:id/cancel` - Cancel request

### Employees
- `GET /api/employees` - List employees
- `GET /api/employees/:id` - Employee details
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Deactivate employee

### Departments
- `GET /api/departments` - List departments
- `POST /api/departments` - Create department
- `PUT /api/departments/:id` - Update department
- `DELETE /api/departments/:id` - Delete department

### Dashboard
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/activities` - Recent activities
- `GET /api/dashboard/attendance-chart` - Chart data
- `GET /api/dashboard/department-stats` - Department stats
- `GET /api/dashboard/monthly-summary` - Monthly summary

## 🛠️ Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **ORM:** Prisma
- **Database:** PostgreSQL
- **Authentication:** JWT
- **Validation:** express-validator

### Web Frontend
- **Framework:** React 18 + Vite
- **Styling:** TailwindCSS
- **Routing:** React Router v6
- **State:** Context API
- **HTTP Client:** Axios
- **Charts:** Chart.js
- **Animations:** Framer Motion
- **Icons:** Lucide React

### Mobile App
- **Framework:** React Native (Expo)
- **Navigation:** React Navigation
- **Storage:** Expo SecureStore
- **Location:** Expo Location
- **Icons:** Expo Vector Icons

## 📱 Screenshots

### Web Dashboard
- Modern dark theme interface
- Real-time attendance tracking
- Interactive charts and reports
- Responsive design

### Mobile App
- Native iOS & Android experience
- One-tap check-in/check-out
- GPS location capture
- Leave management on-the-go

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Request validation
- CORS protection
- Secure token storage (mobile)

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Built with ❤️ by Your Team

