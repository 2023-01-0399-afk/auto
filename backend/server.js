const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
require('dotenv').config();

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../database/liams_auto.db');
const NODE_ENV = process.env.NODE_ENV || 'development';

// ==================== SECURITY MIDDLEWARE ====================
// Apply Helmet for security headers [^36^][^37^][^38^][^39^]
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// Disable X-Powered-By header [^38^][^39^]
app.disable('x-powered-by');

// Rate limiting - DDoS protection [^37^][^38^]
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: {
    success: false,
    message: 'Too many requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit for write operations
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Too many write operations, please try again later.'
  }
});

app.use(generalLimiter);

// Compression middleware [^38^]
app.use(compression());

// CORS configuration
const corsOptions = {
  origin: NODE_ENV === 'production' 
    ? process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000']
    : '*',
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - ${req.ip}`);
  next();
});

// ==================== DATABASE SETUP ====================
// Ensure database directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize Database with performance optimizations [^14^][^16^][^12^]
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('❌ Error opening database:', err);
        process.exit(1);
    } else {
        console.log('✅ Connected to SQLite database');
        initializeDatabase();
    }
});

// Apply SQLite performance PRAGMAs [^14^][^16^][^12^][^42^]
function optimizeDatabase() {
    db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA cache_size = -65536;
        PRAGMA temp_store = MEMORY;
        PRAGMA mmap_size = 536870912;
        PRAGMA wal_autocheckpoint = 10000;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;
    `, (err) => {
        if (err) {
            console.error('❌ Error applying performance PRAGMAs:', err);
        } else {
            console.log('✅ Database performance optimizations applied (WAL mode enabled)');
        }
    });
}

// Initialize database tables
function initializeDatabase() {
    optimizeDatabase();

    const schemaPath = path.join(__dirname, '../database/schema.sql');
    if (fs.existsSync(schemaPath)) {
        const schema = fs.readFileSync(schemaPath, 'utf8');
        db.exec(schema, (err) => {
            if (err) {
                console.error('❌ Error initializing database:', err);
            } else {
                console.log('✅ Database tables initialized');
            }
        });
    }
}

// ==================== ERROR HANDLING ====================
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

const sendResponse = (res, status, data, message = null) => {
    res.status(status).json({
        success: status < 400,
        message,
        data
    });
};

// ==================== VALIDATION MIDDLEWARE ====================
const validateVehicleInput = (req, res, next) => {
    const { make, model, year, purchase_price } = req.body;
    const errors = [];

    if (!make || typeof make !== 'string' || make.trim().length < 1) {
        errors.push('Make is required');
    }
    if (!model || typeof model !== 'string' || model.trim().length < 1) {
        errors.push('Model is required');
    }
    if (!year || !Number.isInteger(year) || year < 1900 || year > 2030) {
        errors.push('Year must be between 1900 and 2030');
    }
    if (!purchase_price || typeof purchase_price !== 'number' || purchase_price < 0) {
        errors.push('Purchase price must be a positive number');
    }

    if (errors.length > 0) {
        return sendResponse(res, 400, null, errors.join(', '));
    }
    next();
};

// ==================== API ROUTES ====================

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// ========== VEHICLES API ==========

app.get('/api/vehicles', asyncHandler(async (req, res) => {
    const { status, search, sort = 'newest', limit = 100, offset = 0 } = req.query;

    let sql = 'SELECT * FROM vehicles WHERE 1=1';
    const params = [];

    if (status && status !== 'all') {
        sql += ' AND status = ?';
        params.push(status);
    }

    if (search) {
        sql += ' AND (make LIKE ? OR model LIKE ? OR vin LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
    }

    switch(sort) {
        case 'oldest':
            sql += ' ORDER BY date_added ASC';
            break;
        case 'price-high':
            sql += ' ORDER BY COALESCE(selling_price, purchase_price) DESC';
            break;
        case 'price-low':
            sql += ' ORDER BY COALESCE(selling_price, purchase_price) ASC';
            break;
        default:
            sql += ' ORDER BY date_added DESC';
    }

    sql += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const vehicles = await new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });

    sendResponse(res, 200, vehicles);
}));

app.get('/api/vehicles/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;

    const vehicle = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM vehicles WHERE id = ?', [id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    if (!vehicle) {
        return sendResponse(res, 404, null, 'Vehicle not found');
    }

    const expenses = await new Promise((resolve, reject) => {
        db.all('SELECT * FROM expenses WHERE vehicle_id = ? ORDER BY expense_date DESC', [id], (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });

    vehicle.expenses = expenses;
    sendResponse(res, 200, vehicle);
}));

app.post('/api/vehicles', writeLimiter, validateVehicleInput, asyncHandler(async (req, res) => {
    const {
        make, model, year, vin, mileage, color, condition,
        fuel_type, transmission, purchase_price, selling_price,
        seller_name, notes
    } = req.body;

    const sql = `INSERT INTO vehicles (
        make, model, year, vin, mileage, color, condition,
        fuel_type, transmission, purchase_price, selling_price,
        seller_name, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const params = [
        make.trim(), model.trim(), year, vin || null, mileage || 0, color || null,
        condition || 'good', fuel_type || 'gasoline', transmission || 'automatic',
        purchase_price, selling_price || null, seller_name || null, notes || null
    ];

    const result = await new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) reject(err);
            else resolve({ id: this.lastID });
        });
    });

    await new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO transactions (vehicle_id, transaction_type, amount, party, notes) VALUES (?, ?, ?, ?, ?)',
            [result.id, 'buy', purchase_price, seller_name || 'Unknown', 'Vehicle purchase'],
            (err) => {
                if (err) reject(err);
                else resolve();
            }
        );
    });

    const vehicle = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM vehicles WHERE id = ?', [result.id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    sendResponse(res, 201, vehicle, 'Vehicle added successfully');
}));

app.put('/api/vehicles/:id', writeLimiter, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    const fields = [];
    const values = [];

    const allowedFields = [
        'make', 'model', 'year', 'vin', 'mileage', 'color', 'condition',
        'fuel_type', 'transmission', 'purchase_price', 'selling_price',
        'seller_name', 'notes', 'status', 'buyer_name', 'final_sell_price', 'date_sold'
    ];

    allowedFields.forEach(field => {
        if (updates[field] !== undefined) {
            fields.push(`${field} = ?`);
            values.push(updates[field]);
        }
    });

    if (fields.length === 0) {
        return sendResponse(res, 400, null, 'No fields to update');
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const sql = `UPDATE vehicles SET ${fields.join(', ')} WHERE id = ?`;

    await new Promise((resolve, reject) => {
        db.run(sql, values, function(err) {
            if (err) reject(err);
            else if (this.changes === 0) {
                return sendResponse(res, 404, null, 'Vehicle not found');
            }
            else resolve();
        });
    });

    const vehicle = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM vehicles WHERE id = ?', [id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    sendResponse(res, 200, vehicle, 'Vehicle updated successfully');
}));

app.delete('/api/vehicles/:id', writeLimiter, asyncHandler(async (req, res) => {
    const { id } = req.params;

    await new Promise((resolve, reject) => {
        db.run('DELETE FROM vehicles WHERE id = ?', [id], function(err) {
            if (err) reject(err);
            else if (this.changes === 0) {
                return sendResponse(res, 404, null, 'Vehicle not found');
            }
            else resolve();
        });
    });

    sendResponse(res, 200, null, 'Vehicle deleted successfully');
}));

app.post('/api/vehicles/:id/sell', writeLimiter, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { final_sell_price, buyer_name, sale_date, notes } = req.body;

    if (!final_sell_price || !buyer_name) {
        return sendResponse(res, 400, null, 'Selling price and buyer name are required');
    }

    const vehicle = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM vehicles WHERE id = ?', [id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    if (!vehicle) {
        return sendResponse(res, 404, null, 'Vehicle not found');
    }

    if (vehicle.status === 'sold') {
        return sendResponse(res, 400, null, 'Vehicle already sold');
    }

    const profit = final_sell_price - vehicle.purchase_price;

    await new Promise((resolve, reject) => {
        db.run(
            'UPDATE vehicles SET status = ?, final_sell_price = ?, buyer_name = ?, date_sold = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            ['sold', final_sell_price, buyer_name, sale_date || new Date().toISOString(), id],
            (err) => {
                if (err) reject(err);
                else resolve();
            }
        );
    });

    await new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO transactions (vehicle_id, transaction_type, amount, party, profit_loss, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [id, 'sell', final_sell_price, buyer_name, profit, notes || 'Vehicle sale'],
            (err) => {
                if (err) reject(err);
                else resolve();
            }
        );
    });

    const updatedVehicle = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM vehicles WHERE id = ?', [id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    sendResponse(res, 200, { vehicle: updatedVehicle, profit }, 'Vehicle sold successfully');
}));

// ========== EXPENSES API ==========

app.post('/api/vehicles/:id/expenses', writeLimiter, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { expense_type, amount, description } = req.body;

    if (!expense_type || !amount) {
        return sendResponse(res, 400, null, 'Expense type and amount are required');
    }

    const result = await new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO expenses (vehicle_id, expense_type, amount, description) VALUES (?, ?, ?, ?)',
            [id, expense_type, amount, description || null],
            function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            }
        );
    });

    const expense = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM expenses WHERE id = ?', [result.id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    sendResponse(res, 201, expense, 'Expense added successfully');
}));

// ========== TRANSACTIONS API ==========

app.get('/api/transactions', asyncHandler(async (req, res) => {
    const { limit = 100, offset = 0 } = req.query;

    const transactions = await new Promise((resolve, reject) => {
        db.all(
            'SELECT t.*, v.make, v.model, v.year FROM transactions t LEFT JOIN vehicles v ON t.vehicle_id = v.id ORDER BY t.transaction_date DESC LIMIT ? OFFSET ?',
            [parseInt(limit), parseInt(offset)],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });

    sendResponse(res, 200, transactions);
}));

// ========== DASHBOARD API ==========

app.get('/api/dashboard/stats', asyncHandler(async (req, res) => {
    const stats = await new Promise((resolve, reject) => {
        db.get(`
            SELECT 
                COUNT(CASE WHEN status = 'available' THEN 1 END) as in_stock,
                COUNT(CASE WHEN status = 'sold' THEN 1 END) as sold,
                COALESCE(SUM(CASE WHEN status = 'sold' THEN final_sell_price - purchase_price END), 0) as total_profit,
                COALESCE(SUM(CASE WHEN status = 'available' THEN purchase_price END), 0) as inventory_value
            FROM vehicles
        `, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    const monthlySales = await new Promise((resolve, reject) => {
        db.all(`
            SELECT 
                strftime('%Y-%m', date_sold) as month,
                COUNT(*) as count,
                SUM(final_sell_price) as revenue
            FROM vehicles
            WHERE status = 'sold' AND date_sold IS NOT NULL
            GROUP BY strftime('%Y-%m', date_sold)
            ORDER BY month DESC
            LIMIT 12
        `, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });

    sendResponse(res, 200, { ...stats, monthly_sales: monthlySales });
}));

// ========== STATIC FILES & FRONTEND ==========

if (NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend')));

    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/index.html'));
    });
}

// ========== ERROR HANDLING ==========

app.use((req, res) => {
    sendResponse(res, 404, null, 'Route not found');
});

// Production-safe error handler [^6^][^37^]
app.use((err, req, res, next) => {
    console.error('Error:', err);

    const message = NODE_ENV === 'production' 
        ? 'Internal server error' 
        : err.message;

    sendResponse(res, err.status || 500, null, message);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    db.close(() => {
        console.log('Database connection closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    db.close(() => {
        console.log('Database connection closed');
        process.exit(0);
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Environment: ${NODE_ENV}`);
    console.log(`🛡️  Security: Helmet + Rate Limiting enabled`);
    console.log(`⚡ Performance: WAL mode + Compression enabled\n`);
    console.log(`📡 API endpoints:`);
    console.log(`   GET    /api/vehicles`);
    console.log(`   POST   /api/vehicles`);
    console.log(`   GET    /api/vehicles/:id`);
    console.log(`   PUT    /api/vehicles/:id`);
    console.log(`   DELETE /api/vehicles/:id`);
    console.log(`   POST   /api/vehicles/:id/sell`);
    console.log(`   POST   /api/vehicles/:id/expenses`);
    console.log(`   GET    /api/transactions`);
    console.log(`   GET    /api/dashboard/stats`);
    console.log(`   GET    /health\n`);
});

module.exports = app;
