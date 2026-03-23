# 📡 API Documentation

## Base URL
`http://localhost:3000/api`

## Endpoints

### GET /vehicles
List all vehicles with filters (status, search, sort).

### POST /vehicles
Add new vehicle. Required: make, model, year, purchase_price.

### GET /vehicles/:id
Get vehicle details including expenses.

### PUT /vehicles/:id
Update vehicle information.

### DELETE /vehicles/:id
Delete vehicle from inventory.

### POST /vehicles/:id/sell
Mark vehicle as sold. Required: final_sell_price, buyer_name, sale_date.

### POST /vehicles/:id/expenses
Add expense. Required: expense_type, amount.

### GET /transactions
View all transactions.

### GET /dashboard/stats
Get dashboard statistics.
