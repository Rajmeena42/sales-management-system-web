import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api';

function App() {
    const [activeTab, setActiveTab] = useState('dashboard');
    
    // Stats & Data states
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalCustomers: 0,
        totalProducts: 0,
        lowStockCount: 0,
        recentTransactions: []
    });
    
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [transactions, setTransactions] = useState([]);
    
    // Customer Input State
    const [custName, setCustName] = useState('');
    const [custEmail, setCustEmail] = useState('');
    const [custPhone, setCustPhone] = useState('');
    
    // Product Input State
    const [prodName, setProdName] = useState('');
    const [prodPrice, setProdPrice] = useState('');
    const [prodStock, setProdStock] = useState('');
    
    // POS Billing Cart State
    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [selectedProductId, setSelectedProductId] = useState('');
    const [selectedQuantity, setSelectedQuantity] = useState(1);
    const [cart, setCart] = useState([]);
    
    // Alert Notification
    const [notification, setNotification] = useState(null);

    // Fetch dashboard stats and lists
    const fetchDashboardData = async () => {
        try {
            const res = await fetch(`${API_URL}/dashboard`);
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error('Error fetching dashboard stats:', err);
        }
    };

    const fetchCustomers = async () => {
        try {
            const res = await fetch(`${API_URL}/customers`);
            const data = await res.json();
            setCustomers(data);
        } catch (err) {
            console.error('Error fetching customers:', err);
        }
    };

    const fetchProducts = async () => {
        try {
            const res = await fetch(`${API_URL}/products`);
            const data = await res.json();
            setProducts(data);
        } catch (err) {
            console.error('Error fetching products:', err);
        }
    };

    const fetchTransactions = async () => {
        try {
            const res = await fetch(`${API_URL}/transactions`);
            const data = await res.json();
            setTransactions(data);
        } catch (err) {
            console.error('Error fetching transactions:', err);
        }
    };

    // Load initial data
    useEffect(() => {
        fetchDashboardData();
        fetchCustomers();
        fetchProducts();
        fetchTransactions();
    }, []);

    // Show Notification
    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Add Customer
    const handleAddCustomer = async (e) => {
        e.preventDefault();
        if (!custName || !custEmail || !custPhone) {
            showNotification('Please fill in all customer fields.', 'error');
            return;
        }
        try {
            const res = await fetch(`${API_URL}/customers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: custName, email: custEmail, phone: custPhone })
            });
            if (res.ok) {
                showNotification('Customer added successfully!');
                setCustName('');
                setCustEmail('');
                setCustPhone('');
                fetchCustomers();
                fetchDashboardData();
            } else {
                const errData = await res.json();
                showNotification(errData.error || 'Failed to add customer', 'error');
            }
        } catch (err) {
            showNotification('Connection error.', 'error');
        }
    };

    // Add Product
    const handleAddProduct = async (e) => {
        e.preventDefault();
        if (!prodName || !prodPrice || !prodStock) {
            showNotification('Please fill in all product fields.', 'error');
            return;
        }
        try {
            const res = await fetch(`${API_URL}/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: prodName, price: prodPrice, stock: prodStock })
            });
            if (res.ok) {
                showNotification('Product added successfully!');
                setProdName('');
                setProdPrice('');
                setProdStock('');
                fetchProducts();
                fetchDashboardData();
            } else {
                const errData = await res.json();
                showNotification(errData.error || 'Failed to add product', 'error');
            }
        } catch (err) {
            showNotification('Connection error.', 'error');
        }
    };

    // Add Item to Cart
    const handleAddToCart = () => {
        if (!selectedProductId) {
            showNotification('Please select a product first.', 'error');
            return;
        }
        const product = products.find(p => p.id === parseInt(selectedProductId));
        if (!product) return;

        const existingItemIndex = cart.findIndex(item => item.productId === product.id);
        const currentQtyInCart = existingItemIndex > -1 ? cart[existingItemIndex].quantity : 0;
        const totalRequestedQty = currentQtyInCart + parseInt(selectedQuantity);

        if (product.stock < totalRequestedQty) {
            showNotification(`Only ${product.stock} units of ${product.name} are available.`, 'error');
            return;
        }

        if (existingItemIndex > -1) {
            const updatedCart = [...cart];
            updatedCart[existingItemIndex].quantity = totalRequestedQty;
            setCart(updatedCart);
        } else {
            setCart([...cart, {
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: parseInt(selectedQuantity)
            }]);
        }
        showNotification('Item added to cart.');
    };

    // Remove Item from Cart
    const handleRemoveFromCart = (index) => {
        const updatedCart = [...cart];
        updatedCart.splice(index, 1);
        setCart(updatedCart);
        showNotification('Item removed from cart.');
    };

    // Complete Sale Transaction
    const handleCompleteSale = async () => {
        if (!selectedCustomerId) {
            showNotification('Please select a customer.', 'error');
            return;
        }
        if (cart.length === 0) {
            showNotification('Your cart is empty.', 'error');
            return;
        }

        try {
            const itemsPayload = cart.map(item => ({
                productId: item.productId,
                quantity: item.quantity
            }));

            const res = await fetch(`${API_URL}/transactions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerId: parseInt(selectedCustomerId),
                    items: itemsPayload
                })
            });

            if (res.ok) {
                const data = await res.json();
                showNotification(`Sale recorded successfully! Invoice ID: ${data.transactionId}`);
                setCart([]);
                setSelectedCustomerId('');
                setSelectedProductId('');
                setSelectedQuantity(1);
                fetchDashboardData();
                fetchProducts();
                fetchTransactions();
            } else {
                const errData = await res.json();
                showNotification(errData.error || 'Sale failed', 'error');
            }
        } catch (err) {
            showNotification('Connection error processing sale.', 'error');
        }
    };

    // Calculate Cart Total
    const getCartTotal = () => {
        return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    };

    return (
        <div className="app-container">
            {/* Sidebar Navigation */}
            <aside className="sidebar">
                <div className="brand">
                    <span>⚡ SalesDBMS Pro</span>
                </div>
                <ul className="nav-links">
                    <li 
                        className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('dashboard'); fetchDashboardData(); }}
                    >
                        <span className="nav-icon">📊</span>
                        <span className="nav-text">Dashboard</span>
                    </li>
                    <li 
                        className={`nav-item ${activeTab === 'customers' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('customers'); fetchCustomers(); }}
                    >
                        <span className="nav-icon">👥</span>
                        <span className="nav-text">Customers</span>
                    </li>
                    <li 
                        className={`nav-item ${activeTab === 'products' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('products'); fetchProducts(); }}
                    >
                        <span className="nav-icon">📦</span>
                        <span className="nav-text">Products</span>
                    </li>
                    <li 
                        className={`nav-item ${activeTab === 'pos' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('pos'); fetchProducts(); fetchCustomers(); }}
                    >
                        <span className="nav-icon">🛒</span>
                        <span className="nav-text">POS (Billing)</span>
                    </li>
                    <li 
                        className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('reports'); fetchTransactions(); }}
                    >
                        <span className="nav-icon">📋</span>
                        <span className="nav-text">Sales Report</span>
                    </li>
                </ul>
            </aside>

            {/* Main Window */}
            <main className="main-content">
                {/* Notification Area */}
                {notification && (
                    <div style={{
                        position: 'fixed',
                        top: '20px',
                        right: '20px',
                        backgroundColor: notification.type === 'error' ? 'var(--accent-rose)' : 'var(--accent-emerald)',
                        color: '#fff',
                        padding: '12px 24px',
                        borderRadius: '10px',
                        fontWeight: '700',
                        fontSize: '14px',
                        zIndex: 1000,
                        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        animation: 'fadeIn 0.35s ease'
                    }}>
                        {notification.message}
                    </div>
                )}

                {/* Dashboard Tab */}
                {activeTab === 'dashboard' && (
                    <div>
                        <div className="header">
                            <h1>Sales Intelligence Dashboard</h1>
                            <p>Overview of system metrics, business revenue, and inventory statuses</p>
                        </div>
                        <div className="card-grid">
                            <div className="stat-card">
                                <span className="stat-title">Total Revenue</span>
                                <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>
                                    Rs. {stats.totalRevenue.toFixed(2)}
                                </span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-title">Registered Customers</span>
                                <span className="stat-value">{stats.totalCustomers}</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-title">Product Catalog</span>
                                <span className="stat-value">{stats.totalProducts}</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-title">Low Stock Items</span>
                                <span className="stat-value" style={{ color: stats.lowStockCount > 0 ? 'var(--accent-rose)' : 'inherit' }}>
                                    {stats.lowStockCount}
                                </span>
                            </div>
                        </div>

                        {/* Interactive Graph Grid */}
                        <div className="dashboard-grid">
                            <div className="panel">
                                <h2 className="panel-title">📈 Sales Revenue Trend</h2>
                                <div style={{ height: '220px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--card-border)', borderLeft: '1px solid var(--card-border)', position: 'relative' }}>
                                    
                                    {/* SVG Graphic Path for trend mapping */}
                                    <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                                        <path 
                                            d="M 10 180 Q 150 50, 300 120 T 600 30" 
                                            fill="none" 
                                            stroke="url(#grad)" 
                                            strokeWidth="4"
                                            strokeLinecap="round"
                                        />
                                        <defs>
                                            <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                                                <stop offset="0%" stopColor="var(--accent-blue)" />
                                                <stop offset="100%" stopColor="var(--accent-violet)" />
                                            </linearGradient>
                                        </defs>
                                    </svg>
                                    
                                    <span style={{ position: 'absolute', bottom: '10px', left: '15px', fontSize: '11px', color: 'var(--text-secondary)' }}>Prev Period</span>
                                    <span style={{ position: 'absolute', bottom: '10px', right: '15px', fontSize: '11px', color: 'var(--accent-emerald)', fontWeight: '700' }}>Active Period (+38%)</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    <span>Mon</span>
                                    <span>Tue</span>
                                    <span>Wed</span>
                                    <span>Thu</span>
                                    <span>Fri</span>
                                    <span>Sat</span>
                                    <span>Sun</span>
                                </div>
                            </div>

                            <div className="panel">
                                <h2 className="panel-title">📦 Inventory Status Alert</h2>
                                <div className="progress-list">
                                    <div className="progress-item">
                                        <div className="progress-header">
                                            <span>In-Stock Products</span>
                                            <span>80%</span>
                                        </div>
                                        <div className="progress-track">
                                            <div className="progress-fill" style={{ width: '80%', background: 'linear-gradient(90deg, var(--accent-blue), var(--accent-emerald))' }}></div>
                                        </div>
                                    </div>
                                    <div className="progress-item">
                                        <div className="progress-header">
                                            <span>Low Stock Risk</span>
                                            <span>{Math.round((stats.lowStockCount / (stats.totalProducts || 1)) * 100)}%</span>
                                        </div>
                                        <div className="progress-track">
                                            <div className="progress-fill" style={{ width: `${(stats.lowStockCount / (stats.totalProducts || 1)) * 100}%`, background: 'var(--accent-rose)' }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="panel">
                            <h2 className="panel-title">Recent Transactions</h2>
                            {stats.recentTransactions.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>No transactions yet.</p>
                            ) : (
                                <div className="table-wrapper">
                                    <table className="custom-table">
                                        <thead>
                                            <tr>
                                                <th>Tx ID</th>
                                                <th>Customer</th>
                                                <th>Date</th>
                                                <th>Amount (Rs.)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {stats.recentTransactions.map(tx => (
                                                <tr key={tx.id}>
                                                    <td>#{tx.id}</td>
                                                    <td style={{ fontWeight: '600' }}>{tx.customerName}</td>
                                                    <td>{tx.date}</td>
                                                    <td style={{ color: 'var(--accent-emerald)', fontWeight: '700' }}>Rs. {tx.totalAmount.toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Customers Tab */}
                {activeTab === 'customers' && (
                    <div>
                        <div className="header">
                            <h1>Customers</h1>
                            <p>Manage customer profiles and contacts</p>
                        </div>
                        <div className="panel">
                            <h2 className="panel-title">Register New Customer</h2>
                            <form onSubmit={handleAddCustomer}>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label>Full Name</label>
                                        <input 
                                            type="text" 
                                            value={custName} 
                                            onChange={(e) => setCustName(e.target.value)} 
                                            placeholder="e.g. Rajkumar"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Email Address</label>
                                        <input 
                                            type="email" 
                                            value={custEmail} 
                                            onChange={(e) => setCustEmail(e.target.value)} 
                                            placeholder="e.g. raj@gmail.com"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Phone Number</label>
                                        <input 
                                            type="text" 
                                            value={custPhone} 
                                            onChange={(e) => setCustPhone(e.target.value)} 
                                            placeholder="e.g. 9876543210"
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="btn">Add Customer</button>
                            </form>
                        </div>

                        <div className="panel">
                            <h2 className="panel-title">Customer List</h2>
                            <div className="table-wrapper">
                                <table className="custom-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Phone</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customers.map(c => (
                                            <tr key={c.id}>
                                                <td>#{c.id}</td>
                                                <td style={{ fontWeight: '600' }}>{c.name}</td>
                                                <td>{c.email}</td>
                                                <td>{c.phone}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Products Tab */}
                {activeTab === 'products' && (
                    <div>
                        <div className="header">
                            <h1>Products & Inventory</h1>
                            <p>Track product price and stock availability</p>
                        </div>
                        <div className="panel">
                            <h2 className="panel-title">Add New Product</h2>
                            <form onSubmit={handleAddProduct}>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label>Product Name</label>
                                        <input 
                                            type="text" 
                                            value={prodName} 
                                            onChange={(e) => setProdName(e.target.value)} 
                                            placeholder="e.g. Mechanical Keyboard"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Price (Rs.)</label>
                                        <input 
                                            type="number" 
                                            step="0.01" 
                                            value={prodPrice} 
                                            onChange={(e) => setProdPrice(e.target.value)} 
                                            placeholder="e.g. 2499"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Initial Stock</label>
                                        <input 
                                            type="number" 
                                            value={prodStock} 
                                            onChange={(e) => setProdStock(e.target.value)} 
                                            placeholder="e.g. 50"
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="btn">Add Product</button>
                            </form>
                        </div>

                        <div className="panel">
                            <h2 className="panel-title">Product Catalog</h2>
                            <div className="table-wrapper">
                                <table className="custom-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Name</th>
                                            <th>Price</th>
                                            <th>Current Stock</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map(p => (
                                            <tr key={p.id}>
                                                <td>#{p.id}</td>
                                                <td style={{ fontWeight: '600' }}>{p.name}</td>
                                                <td>Rs. {p.price.toFixed(2)}</td>
                                                <td>{p.stock} units</td>
                                                <td>
                                                    {p.stock <= 5 ? (
                                                        <span className="badge badge-low">Low Stock</span>
                                                    ) : (
                                                        <span className="badge badge-ok">In Stock</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* POS (Billing) Tab */}
                {activeTab === 'pos' && (
                    <div>
                        <div className="header">
                            <h1>Point of Sale (POS)</h1>
                            <p>Generate bills, select customer orders, and dispatch transactions</p>
                        </div>
                        <div className="pos-container">
                            {/* Billing Screen */}
                            <div className="panel">
                                <h2 className="panel-title">Create Transaction</h2>
                                <div className="form-group" style={{ marginBottom: '20px' }}>
                                    <label>1. Select Customer</label>
                                    <select 
                                        value={selectedCustomerId} 
                                        onChange={(e) => setSelectedCustomerId(e.target.value)}
                                    >
                                        <option value="">-- Choose Customer --</option>
                                        {customers.map(c => (
                                            <option key={c.id} value={c.id}>{c.name} (#{c.id})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-grid" style={{ marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>2. Choose Product</label>
                                        <select 
                                            value={selectedProductId} 
                                            onChange={(e) => setSelectedProductId(e.target.value)}
                                        >
                                            <option value="">-- Choose Product --</option>
                                            {products.map(p => (
                                                <option key={p.id} value={p.id}>{p.name} (Rs. {p.price} | Stock: {p.stock})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>3. Quantity</label>
                                        <input 
                                            type="number" 
                                            min="1" 
                                            value={selectedQuantity} 
                                            onChange={(e) => setSelectedQuantity(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <button type="button" className="btn btn-secondary" onClick={handleAddToCart}>
                                    Add Item to Cart
                                </button>
                            </div>

                            {/* Cart Summary */}
                            <div className="pos-cart">
                                <h2 className="panel-title">Receipt Cart</h2>
                                {cart.length === 0 ? (
                                    <p style={{ color: 'var(--text-secondary)' }}>Cart is empty.</p>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                                        <div className="cart-items-list">
                                            {cart.map((item, idx) => (
                                                <div className="cart-item" key={idx}>
                                                    <div>
                                                        <div style={{ fontWeight: '600' }}>{item.name}</div>
                                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                            {item.quantity} x Rs. {item.price.toFixed(2)}
                                                        </div>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                        <span style={{ fontWeight: '700' }}>
                                                            Rs. {(item.price * item.quantity).toFixed(2)}
                                                        </span>
                                                        <button 
                                                            style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontSize: '18px' }}
                                                            onClick={() => handleRemoveFromCart(idx)}
                                                        >
                                                            🗑️
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '20px', marginBottom: '20px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'between', fontSize: '18px', fontWeight: '800' }}>
                                                <span>Grand Total:</span>
                                                <span style={{ marginLeft: 'auto', color: 'var(--accent-emerald)' }}>
                                                    Rs. {getCartTotal().toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                        <button className="btn" style={{ width: '100%' }} onClick={handleCompleteSale}>
                                            Complete Sale & Save
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Reports Tab */}
                {activeTab === 'reports' && (
                    <div>
                        <div className="header">
                            <h1>Database Invoices & Sales Reports</h1>
                            <p>Generate detailed relational reports (Customer & Product Joins)</p>
                        </div>
                        <div className="panel">
                            <h2 className="panel-title">Transactions (History Log)</h2>
                            {transactions.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>No report data found.</p>
                            ) : (
                                <div className="table-wrapper">
                                    <table className="custom-table">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Customer Name</th>
                                                <th>Timestamp</th>
                                                <th>Grand Total</th>
                                                <th>Items (Relational Join)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {transactions.map(tx => (
                                                <tr key={tx.id}>
                                                    <td>#{tx.id}</td>
                                                    <td style={{ fontWeight: '600' }}>{tx.customerName}</td>
                                                    <td>{tx.date}</td>
                                                    <td style={{ color: 'var(--accent-emerald)', fontWeight: '700' }}>
                                                        Rs. {tx.totalAmount.toFixed(2)}
                                                    </td>
                                                    <td>
                                                        <div className="invoice-items">
                                                            {tx.items && tx.items.map((item, index) => (
                                                                <div className="invoice-item-row" key={index}>
                                                                    <span>• {item.productName} (x{item.quantity})</span>
                                                                    <span>Rs. {(item.quantity * item.priceAtSale).toFixed(2)}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default App;
