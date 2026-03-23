
# 🚗 LIAM'S AUTO TRACK - FULL STACK VEHICLE MANAGEMENT SYSTEM

## 📦 Complete Project Structure

```
liams_auto_track_fullstack/
├── backend/
│   └── server.js              # Express.js API server with all endpoints
├── database/
│   └── schema.sql             # SQLite database schema with tables & views
├── frontend/
│   ├── index.html             # Main application UI
│   ├── css/
│   │   └── style.css          # Cyberpunk theme styling
│   └── js/
│       └── app.js             # Frontend JavaScript application
├── package.json               # Node.js dependencies & scripts
├── README.md                  # Project documentation
├── .env.example               # Environment configuration template
├── .gitignore                 # Git ignore rules
├── start.sh                   # Linux/Mac startup script
└── start.bat                  # Windows startup script
```

## 🚀 QUICK START GUIDE

### Step 1: Install Dependencies
```bash
cd liams_auto_track_fullstack
npm install
```

### Step 2: Start the Backend Server
```bash
# Linux/Mac
./start.sh

# Windows
start.bat

# Or directly with Node
npm start
```

### Step 3: Open the Frontend
Open `frontend/index.html` in your web browser.

## 📡 API ENDPOINTS

### Vehicles
- `GET    /api/vehicles` - List all vehicles (with filters)
- `POST   /api/vehicles` - Add new vehicle
- `GET    /api/vehicles/:id` - Get vehicle details with expenses
- `PUT    /api/vehicles/:id` - Update vehicle
- `DELETE /api/vehicles/:id` - Delete vehicle
- `POST   /api/vehicles/:id/sell` - Sell vehicle
- `POST   /api/vehicles/:id/expenses` - Add expense

### Transactions
- `GET /api/transactions` - Get transaction history

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics & monthly sales

## 🗄️ DATABASE SCHEMA

### Tables:
1. **vehicles** - Main inventory table
   - id, make, model, year, vin, mileage, color
   - condition, fuel_type, transmission
   - purchase_price, selling_price, status
   - seller_name, buyer_name, dates

2. **transactions** - Buy/sell records
   - Tracks all financial transactions
   - Profit/loss calculations

3. **expenses** - Additional costs per vehicle
   - Repairs, cleaning, parts, marketing, etc.

4. **customers** - Buyer/seller contacts

### Views:
- **vehicle_profit_summary** - Net profit per vehicle
- **monthly_sales_report** - Aggregated monthly data

## ✨ FEATURES

### Frontend
- 🎨 Cyberpunk neon theme with animations
- 📱 Fully responsive design
- 🔍 Real-time search & filtering
- 📊 Interactive analytics dashboard
- 🔔 Toast notifications
- 📝 Modal forms for sell/expense operations

### Backend
- ✅ RESTful API design
- ✅ Input validation & error handling
- ✅ SQL injection prevention
- ✅ CORS enabled
- ✅ Async/await patterns
- ✅ Proper HTTP status codes

### Database
- ✅ SQLite (file-based, no setup needed)
- ✅ Indexed for performance
- ✅ Foreign key constraints
- ✅ Automated views for reporting

## 🔧 CONFIGURATION

Create a `.env` file:
```
PORT=3000
NODE_ENV=development
DB_PATH=./database/liams_auto.db
```

## 🛡️ SECURITY FEATURES

- Parameterized SQL queries (prevents injection)
- Input validation on all endpoints
- CORS configuration
- Error handling without data exposure
- Foreign key constraints

## 📊 DASHBOARD METRICS

- Vehicles in stock
- Total vehicles sold
- Total profit
- Inventory value
- Monthly sales chart
- Sell-through rate
- Average profit per vehicle

## 🎯 USAGE WORKFLOW

1. **Add Vehicle** → Enter details & purchase price
2. **View Inventory** → Search, filter, manage vehicles
3. **Add Expenses** → Track repairs, cleaning costs
4. **Sell Vehicle** → Record sale price & buyer
5. **View Reports** → Check profit/loss analytics

## 📝 TECHNOLOGY STACK

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JS |
| Backend | Node.js, Express.js |
| Database | SQLite3 |
| Styling | Custom CSS (Cyberpunk Theme) |
| Fonts | Orbitron, Rajdhani (Google Fonts) |

## 🎨 THEME COLORS

- Neon Blue: #00f3ff
- Neon Pink: #ff00ff
- Neon Green: #39ff14
- Neon Orange: #ff8c00
- Dark Background: #0a0a0f

## 🔧 TROUBLESHOOTING

### Port 3000 is already in use
Change PORT in .env file or kill the process using port 3000.

### Database locked
SQLite allows only one writer at a time. Wait a moment and retry.

### Frontend can't connect to backend
- Check that backend is running on port 3000
- Verify CORS is enabled in server.js
- Check browser console for errors

## 📈 FUTURE ENHANCEMENTS

Potential features to add:
- User authentication (JWT)
- Image upload for vehicles
- PDF invoice generation
- Email notifications
- Multi-user support
- Cloud deployment (Docker)
- Mobile app (React Native)

---
Built with ❤️ for Liam's Auto Shop
Version 1.0.0
