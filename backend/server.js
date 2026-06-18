import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Setup local DB directory and file paths
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const customerFile = path.join(dataDir, 'customers.json');
const productFile = path.join(dataDir, 'products.json');
const transactionFile = path.join(dataDir, 'transactions.json');
const saleItemFile = path.join(dataDir, 'sales.json');

// Helper functions for reading/writing JSON files
function readData(file) {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, JSON.stringify([]));
        return [];
    }
    try {
        const data = fs.readFileSync(file, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        return [];
    }
}

function writeData(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Ensure database files are initialized
readData(customerFile);
readData(productFile);
readData(transactionFile);
readData(saleItemFile);

function initializeMockData() {
    const customers = readData(customerFile);
    if (customers.length === 0) {
        const defaultCustomers = [
            { id: 1, name: "Rajkumar", email: "rajkumar@gmail.com", phone: "9876543210" },
            { id: 2, name: "Amit Sharma", email: "amit.sharma@yahoo.com", phone: "9123456789" },
            { id: 3, name: "Priya Patel", email: "priya.patel@outlook.com", phone: "8887776665" }
        ];
        writeData(customerFile, defaultCustomers);
    }

    const products = readData(productFile);
    if (products.length === 0) {
        const defaultProducts = [
            { id: 1, name: "Mechanical Keyboard", price: 2499.00, stock: 45 },
            { id: 2, name: "Wireless Mouse", price: 899.00, stock: 3 },
            { id: 3, name: "Gaming Headset", price: 3499.00, stock: 12 },
            { id: 4, name: "USB-C Hub Adapter", price: 1299.00, stock: 5 },
            { id: 5, name: "Full HD Monitor", price: 8999.00, stock: 8 }
        ];
        writeData(productFile, defaultProducts);
    }

    const transactions = readData(transactionFile);
    const sales = readData(saleItemFile);
    if (transactions.length === 0 && sales.length === 0) {
        const defaultTx = [
            { id: 1, customerId: 1, date: "2026-06-18 09:30", totalAmount: 3398.00 },
            { id: 2, customerId: 2, date: "2026-06-18 10:15", totalAmount: 8999.00 }
        ];
        const defaultSales = [
            { transactionId: 1, productId: 1, quantity: 1, priceAtSale: 2499.00 },
            { transactionId: 1, productId: 2, quantity: 1, priceAtSale: 899.00 },
            { transactionId: 2, productId: 5, quantity: 1, priceAtSale: 8999.00 }
        ];
        writeData(transactionFile, defaultTx);
        writeData(saleItemFile, defaultSales);
    }
}

initializeMockData();

// API Endpoints

// 1. Get Dashboard Stats
app.get('/api/dashboard', (req, res) => {
    const customers = readData(customerFile);
    const products = readData(productFile);
    const transactions = readData(transactionFile);

    const totalRevenue = transactions.reduce((acc, tx) => acc + tx.totalAmount, 0);
    const lowStockCount = products.filter(p => p.stock <= 5).length;
    
    // Get recent transactions (last 5)
    const recentTransactions = [...transactions].reverse().slice(0, 5).map(tx => {
        const cust = customers.find(c => c.id === tx.customerId);
        return {
            ...tx,
            customerName: cust ? cust.name : 'Unknown Customer'
        };
    });

    res.json({
        totalRevenue,
        totalCustomers: customers.length,
        totalProducts: products.length,
        lowStockCount,
        recentTransactions
    });
});

// 2. Customers Endpoints
app.get('/api/customers', (req, res) => {
    res.json(readData(customerFile));
});

app.post('/api/customers', (req, res) => {
    const { name, email, phone } = req.body;
    if (!name || !email || !phone) {
        return res.status(400).json({ error: 'Please provide name, email, and phone' });
    }

    const customers = readData(customerFile);
    const newId = customers.length > 0 ? customers[customers.length - 1].id + 1 : 1;
    const newCustomer = { id: newId, name, email, phone };
    
    customers.push(newCustomer);
    writeData(customerFile, customers);
    res.status(201).json(newCustomer);
});

// 3. Products Endpoints
app.get('/api/products', (req, res) => {
    res.json(readData(productFile));
});

app.post('/api/products', (req, res) => {
    const { name, price, stock } = req.body;
    if (!name || price === undefined || stock === undefined) {
        return res.status(400).json({ error: 'Please provide name, price, and stock' });
    }

    const products = readData(productFile);
    const newId = products.length > 0 ? products[products.length - 1].id + 1 : 1;
    const newProduct = {
        id: newId,
        name,
        price: parseFloat(price),
        stock: parseInt(stock)
    };

    products.push(newProduct);
    writeData(productFile, products);
    res.status(201).json(newProduct);
});

// 4. Sales / Transactions Endpoints
app.get('/api/transactions', (req, res) => {
    const transactions = readData(transactionFile);
    const sales = readData(saleItemFile);
    const customers = readData(customerFile);
    const products = readData(productFile);

    const detailedTransactions = transactions.map(tx => {
        const cust = customers.find(c => c.id === tx.customerId);
        const items = sales
            .filter(s => s.transactionId === tx.id)
            .map(item => {
                const prod = products.find(p => p.id === item.productId);
                return {
                    ...item,
                    productName: prod ? prod.name : 'Unknown Product'
                };
            });
        
        return {
            ...tx,
            customerName: cust ? cust.name : 'Unknown Customer',
            items
        };
    });

    res.json(detailedTransactions);
});

app.post('/api/transactions', (req, res) => {
    const { customerId, items } = req.body; // items: [{ productId, quantity }]
    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Invalid transaction payload' });
    }

    const customers = readData(customerFile);
    const products = readData(productFile);
    const transactions = readData(transactionFile);
    const sales = readData(saleItemFile);

    const customer = customers.find(c => c.id === parseInt(customerId));
    if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
    }

    let totalAmount = 0;
    const validatedItems = [];

    // Validate stock and calculate amount
    for (const item of items) {
        const prod = products.find(p => p.id === parseInt(item.productId));
        if (!prod) {
            return res.status(404).json({ error: `Product ID ${item.productId} not found` });
        }
        if (prod.stock < item.quantity) {
            return res.status(400).json({ error: `Insufficient stock for product: ${prod.name}` });
        }
        totalAmount += prod.price * item.quantity;
        validatedItems.push({
            productId: prod.id,
            quantity: item.quantity,
            priceAtSale: prod.price
        });
    }

    // Deduct stock
    validatedItems.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        prod.stock -= item.quantity;
    });
    writeData(productFile, products);

    // Save transaction
    const txId = transactions.length > 0 ? transactions[transactions.length - 1].id + 1 : 1;
    const date = new Date().toISOString().replace('T', ' ').substring(0, 16);
    
    const newTransaction = {
        id: txId,
        customerId: customer.id,
        date,
        totalAmount
    };
    transactions.push(newTransaction);
    writeData(transactionFile, transactions);

    // Save sales items
    validatedItems.forEach(item => {
        sales.push({
            transactionId: txId,
            ...item
        });
    });
    writeData(saleItemFile, sales);

    res.status(201).json({
        success: true,
        transactionId: txId,
        totalAmount
    });
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
