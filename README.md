# 🚗 Liam's Auto Track - Vehicle Management System

A complete full-stack application for managing vehicle buy and sell operations for Liam's Shop.

## 📁 Project Structure

```
liams_auto_track/
├── backend/
│   └── server.js          # Express.js API server
├── database/
│   └── schema.sql         # SQLite database schema
├── frontend/              # Frontend files
│   ├── index.html
│   ├── css/
│   └── js/
├── package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Start the server:**
```bash
# Production mode
npm start

# Development mode (with auto-reload)
npm run dev
```

3. **Open the application:**
```
Frontend: Open frontend/index.html in your browser
Backend API: http://localhost:3000
```

## 📡 API Endpoints

### Vehicles
- `GET    /api/vehicles` - Get all vehicles (with filters)
- `POST   /api/vehicles` - Add new vehicle
- `GET    /api/vehicles/:id` - Get vehicle details
- `PUT    /api/vehicles/:id` - Update vehicle
- `DELETE /api/vehicles/:id` - Delete vehicle
- `POST   /api/vehicles/:id/sell` - Sell vehicle
- `POST   /api/vehicles/:id/expenses` - Add expense

### Transactions
- `GET /api/transactions` - Get transaction history

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

## 🔧 Query Parameters

### GET /api/vehicles
- `status` - Filter by status (available, pending, sold, all)
- `search` - Search by make, model, or VIN
- `sort` - Sort by (newest, oldest, price-high, price-low)

Example:
```
GET /api/vehicles?status=available&search=toyota&sort=price-low
```

## 📊 Database Schema

The application uses SQLite with the following tables:

- **vehicles** - Vehicle inventory
- **transactions** - Buy/sell transaction records
- **expenses** - Additional vehicle expenses (repairs, cleaning, etc.)
- **customers** - Buyer/seller information

## 🛠️ Technologies Used

### Backend
- Node.js
- Express.js
- SQLite3
- CORS

### Frontend
- HTML5
- CSS3 (Cyberpunk Theme)
- Vanilla JavaScript

## 🔒 Security Features

- Input validation
- SQL injection prevention (parameterized queries)
- CORS enabled
- Error handling middleware

## 📝 License

MIT License - Feel free to use for your own auto shop!

## 👨‍💻 Support

For issues or feature requests, please contact the development team.

---
Built with ❤️ for Liam's Shop
