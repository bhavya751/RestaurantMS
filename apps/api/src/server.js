import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { connectDB } from './db.js';
import authRoutes from './routes/auth.routes.js';
import tenantRoutes from './routes/tenants.routes.js';
import adminRoutes from './routes/admin.routes.js';
import publicRoutes from './routes/public.routes.js';
import floorRoutes from './routes/floors.routes.js';
import tableRoutes from './routes/tables.routes.js';
import branchRoutes from './routes/branches.routes.js';
import menuRoutes from './routes/menu.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import bookingRoutes, { expireStaleHolds } from './routes/bookings.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import billingRoutes from './routes/billing.routes.js';
import qrRoutes from './routes/qr.routes.js';
import staffRoutes from './routes/staff.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import crmRoutes from './routes/crm.routes.js';
import reportsRoutes from './routes/reports.routes.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/api/v1/health', (_req, res) => res.json({ ok: true }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tenants', tenantRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/floors', floorRoutes);
app.use('/api/v1/tables', tableRoutes);
app.use('/api/v1/branches', branchRoutes);
app.use('/uploads', express.static(path.resolve('uploads')));
app.use('/api/v1/menu', menuRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/qr', qrRoutes);
app.use('/api/v1/staff', staffRoutes);
app.use('/api/v1/ops', inventoryRoutes);
app.use('/api/v1/crm', crmRoutes);
app.use('/api/v1/reports', reportsRoutes);

app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

connectDB()
  .then(() => {
    const server = http.createServer(app);
    const io = new Server(server, { cors: { origin: true, credentials: true } });
    io.on('connection', (socket) => {
      socket.on('join:branch', ({ restaurantId, branchId }) => {
        if (restaurantId && branchId) socket.join(`tenant:${restaurantId}:branch:${branchId}`);
      });
    });
    app.set('io', io);
    setInterval(() => { expireStaleHolds().catch(() => {}); }, 60000);
    server.listen(config.port, () => console.log(`API + Socket.IO running on http://localhost:${config.port}`));
  })
  .catch((err) => {
    console.error('Failed to connect DB:', err.message);
    process.exit(1);
  });
