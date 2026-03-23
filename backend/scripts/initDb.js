const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../../database/liams_auto.db');
const SCHEMA_PATH = path.join(__dirname, '../../database/schema.sql');

// Ensure database directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('❌ Error opening database:', err);
        process.exit(1);
    }
    console.log('✅ Connected to SQLite database');
});

// Read and execute schema
const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');

db.exec(schema, (err) => {
    if (err) {
        console.error('❌ Error initializing schema:', err);
        process.exit(1);
    }
    console.log('✅ Database schema initialized');

    // Check if already has data
    db.get('SELECT COUNT(*) as count FROM vehicles', (err, row) => {
        if (err) {
            console.error('❌ Error checking data:', err);
            process.exit(1);
        }

        if (row.count > 0) {
            console.log(`⚠️  Database already has ${row.count} vehicles. Skipping sample data.`);
            console.log('✅ Database initialization complete!');
            db.close();
        } else {
            console.log('📊 Inserting sample data...');
            insertSampleData();
        }
    });
});

function insertSampleData() {
    const sampleVehicles = [
        {
            make: 'Toyota', model: 'Camry', year: 2020, vin: '4T1BF1FK9HU123456',
            mileage: 45000, color: 'Midnight Black', condition: 'good',
            fuel_type: 'gasoline', transmission: 'automatic',
            purchase_price: 18500, selling_price: 22900,
            seller_name: 'John Smith', status: 'available'
        },
        {
            make: 'Honda', model: 'Civic', year: 2019, vin: '19XFC2F59KE123456',
            mileage: 62000, color: 'Pearl White', condition: 'excellent',
            fuel_type: 'gasoline', transmission: 'automatic',
            purchase_price: 15200, selling_price: 18900,
            seller_name: 'Sarah Johnson', status: 'available'
        },
        {
            make: 'Ford', model: 'Mustang', year: 2021, vin: '1FA6P8CF1M1234567',
            mileage: 28000, color: 'Race Red', condition: 'excellent',
            fuel_type: 'gasoline', transmission: 'manual',
            purchase_price: 28500, selling_price: 32900,
            seller_name: 'Mike Davis', status: 'sold',
            buyer_name: 'Alex Thompson', final_sell_price: 31500,
            date_sold: '2024-02-15'
        },
        {
            make: 'BMW', model: 'X5', year: 2020, vin: '5UXCR6C02L9B12345',
            mileage: 38000, color: 'Alpine White', condition: 'good',
            fuel_type: 'diesel', transmission: 'automatic',
            purchase_price: 42500, selling_price: 48900,
            seller_name: 'Emily Brown', status: 'pending'
        },
        {
            make: 'Tesla', model: 'Model 3', year: 2022, vin: '5YJ3E1EA8PF123456',
            mileage: 15000, color: 'Deep Blue Metallic', condition: 'excellent',
            fuel_type: 'electric', transmission: 'automatic',
            purchase_price: 35200, selling_price: 39900,
            seller_name: 'David Lee', status: 'available'
        },
        {
            make: 'Chevrolet', model: 'Silverado', year: 2021, vin: '3GCUYDED9MG123456',
            mileage: 55000, color: 'Summit White', condition: 'good',
            fuel_type: 'gasoline', transmission: 'automatic',
            purchase_price: 28900, selling_price: 32500,
            seller_name: 'Robert Wilson', status: 'sold',
            buyer_name: 'Jennifer Martinez', final_sell_price: 32000,
            date_sold: '2024-01-20'
        }
    ];

    let completed = 0;
    const total = sampleVehicles.length;

    sampleVehicles.forEach((vehicle) => {
        const sql = `INSERT INTO vehicles (
            make, model, year, vin, mileage, color, condition,
            fuel_type, transmission, purchase_price, selling_price,
            seller_name, status, buyer_name, final_sell_price, date_sold
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        const params = [
            vehicle.make, vehicle.model, vehicle.year, vehicle.vin,
            vehicle.mileage, vehicle.color, vehicle.condition,
            vehicle.fuel_type, vehicle.transmission, vehicle.purchase_price,
            vehicle.selling_price, vehicle.seller_name, vehicle.status,
            vehicle.buyer_name || null, vehicle.final_sell_price || null,
            vehicle.date_sold || null
        ];

        db.run(sql, params, function(err) {
            if (err) {
                console.error('❌ Error inserting vehicle:', err.message);
                completed++;
                checkComplete();
                return;
            }

            const vehicleId = this.lastID;

            // Add purchase transaction
            db.run(
                'INSERT INTO transactions (vehicle_id, transaction_type, amount, party, notes) VALUES (?, ?, ?, ?, ?)',
                [vehicleId, 'buy', vehicle.purchase_price, vehicle.seller_name, 'Initial purchase'],
                (err) => {
                    if (err) console.error('❌ Error inserting buy transaction:', err.message);
                }
            );

            // Add sale transaction if sold
            if (vehicle.status === 'sold') {
                const profit = vehicle.final_sell_price - vehicle.purchase_price;
                db.run(
                    'INSERT INTO transactions (vehicle_id, transaction_type, amount, party, profit_loss, notes) VALUES (?, ?, ?, ?, ?, ?)',
                    [vehicleId, 'sell', vehicle.final_sell_price, vehicle.buyer_name, profit, 'Vehicle sale'],
                    (err) => {
                        if (err) console.error('❌ Error inserting sell transaction:', err.message);
                    }
                );
            }

            // Add sample expenses
            if (vehicle.status === 'sold' || vehicle.status === 'available') {
                const expenses = [
                    { type: 'cleaning', amount: 150, desc: 'Interior & exterior detailing' },
                    { type: 'inspection', amount: 75, desc: 'Safety inspection' }
                ];

                expenses.forEach(exp => {
                    db.run(
                        'INSERT INTO expenses (vehicle_id, expense_type, amount, description) VALUES (?, ?, ?, ?)',
                        [vehicleId, exp.type, exp.amount, exp.desc],
                        (err) => {
                            if (err) console.error('❌ Error inserting expense:', err.message);
                        }
                    );
                });
            }

            completed++;
            console.log(`✅ Added ${vehicle.year} ${vehicle.make} ${vehicle.model}`);
            checkComplete();
        });
    });

    function checkComplete() {
        if (completed === total) {
            console.log(`\n✅ Successfully inserted ${total} sample vehicles`);
            console.log('✅ Database initialization complete!');
            console.log('\n🚀 You can now start the server with: npm start');
            db.close();
        }
    }
}
