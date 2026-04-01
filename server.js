// ============================================================
// Metro Route and Pass Management System — Express Server
// ============================================================
const express = require('express');
const mysql = require('mysql2/promise');
const QRCode = require('qrcode');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// MySQL Connection — UPDATE YOUR PASSWORD HERE (line ~20)
// ============================================================
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root123',   // <-- YOUR MYSQL PASSWORD (not pushed to GitHub)
  database: 'metro_db',
  waitForConnections: true,
  connectionLimit: 10
});

// Test connection
(async () => {
  try {
    const conn = await pool.getConnection();
    console.log('✅  Connected to MySQL database: metro_db');
    conn.release();
  } catch (err) {
    console.error('❌  MySQL connection failed:', err.message);
    process.exit(1);
  }
})();

// ============================================================
// HELPER: convert array of objects to CSV string
// ============================================================
function toCSV(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  rows.forEach(r => {
    lines.push(headers.map(h => {
      let v = r[h] == null ? '' : String(r[h]);
      if (v.includes(',') || v.includes('"') || v.includes('\n'))
        v = '"' + v.replace(/"/g, '""') + '"';
      return v;
    }).join(','));
  });
  return lines.join('\n');
}

// Middleware to handle CSV format
function handleFormat(res, rows, filename) {
  if (res.req.query.format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    return res.send(toCSV(rows));
  }
  res.json(rows);
}

// ============================================================
// STATIONS
// ============================================================
app.get('/api/stations', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM stations ORDER BY station_id');
    handleFormat(res, rows, 'stations');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/stations/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM stations WHERE station_id = ?', [req.params.id]);
    res.json(rows[0] || {});
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/stations', async (req, res) => {
  try {
    const { station_name, line_color, zone, latitude, longitude } = req.body;
    const [result] = await pool.query(
      'INSERT INTO stations (station_name, line_color, zone, latitude, longitude) VALUES (?,?,?,?,?)',
      [station_name, line_color || 'Blue', zone, latitude || null, longitude || null]
    );
    res.json({ message: 'Station added!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/stations/:id', async (req, res) => {
  try {
    const { station_name, line_color, zone, latitude, longitude, is_active } = req.body;
    await pool.query(
      'UPDATE stations SET station_name=?, line_color=?, zone=?, latitude=?, longitude=?, is_active=? WHERE station_id=?',
      [station_name, line_color, zone, latitude, longitude, is_active ?? 1, req.params.id]
    );
    res.json({ message: 'Station updated!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/stations/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM stations WHERE station_id = ?', [req.params.id]);
    res.json({ message: 'Station deleted!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// ROUTES
// ============================================================
app.get('/api/routes', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.*, s1.station_name AS start_station, s2.station_name AS end_station
      FROM routes r
      LEFT JOIN stations s1 ON r.start_station_id = s1.station_id
      LEFT JOIN stations s2 ON r.end_station_id   = s2.station_id
      ORDER BY r.route_id
    `);
    handleFormat(res, rows, 'routes');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/routes/:id/stations', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT rs.stop_order, rs.distance_from_start_km, s.*
      FROM route_stations rs
      JOIN stations s ON rs.station_id = s.station_id
      WHERE rs.route_id = ?
      ORDER BY rs.stop_order
    `, [req.params.id]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/routes', async (req, res) => {
  try {
    const { route_name, start_station_id, end_station_id, total_stops } = req.body;
    const [result] = await pool.query(
      'INSERT INTO routes (route_name, start_station_id, end_station_id, total_stops) VALUES (?,?,?,?)',
      [route_name, start_station_id, end_station_id, total_stops || 0]
    );
    res.json({ message: 'Route added!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/routes/:id', async (req, res) => {
  try {
    const { route_name, start_station_id, end_station_id, total_stops } = req.body;
    await pool.query(
      'UPDATE routes SET route_name=?, start_station_id=?, end_station_id=?, total_stops=? WHERE route_id=?',
      [route_name, start_station_id, end_station_id, total_stops, req.params.id]
    );
    res.json({ message: 'Route updated!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/routes/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM route_stations WHERE route_id = ?', [req.params.id]);
    await pool.query('DELETE FROM routes WHERE route_id = ?', [req.params.id]);
    res.json({ message: 'Route deleted!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// PASS TYPES
// ============================================================
app.get('/api/pass-types', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pass_types ORDER BY pass_type_id');
    handleFormat(res, rows, 'pass_types');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/pass-types', async (req, res) => {
  try {
    const { type_name, duration_days, base_price, concession_type, discount_pct } = req.body;
    const [result] = await pool.query(
      'INSERT INTO pass_types (type_name, duration_days, base_price, concession_type, discount_pct) VALUES (?,?,?,?,?)',
      [type_name, duration_days, base_price, concession_type || 'none', discount_pct || 0]
    );
    res.json({ message: 'Pass type added!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/pass-types/:id', async (req, res) => {
  try {
    const { type_name, duration_days, base_price, concession_type, discount_pct } = req.body;
    await pool.query(
      'UPDATE pass_types SET type_name=?, duration_days=?, base_price=?, concession_type=?, discount_pct=? WHERE pass_type_id=?',
      [type_name, duration_days, base_price, concession_type, discount_pct, req.params.id]
    );
    res.json({ message: 'Pass type updated!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/pass-types/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM pass_types WHERE pass_type_id = ?', [req.params.id]);
    res.json({ message: 'Pass type deleted!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// PASSES
// ============================================================
app.get('/api/passes', async (req, res) => {
  try {
    let q = `
      SELECT p.*, u.name AS user_name, u.email, pt.type_name, pt.concession_type
      FROM passes p
      JOIN users u ON p.user_id = u.user_id
      JOIN pass_types pt ON p.pass_type_id = pt.pass_type_id
    `;
    const params = [];
    if (req.query.user_id) { q += ' WHERE p.user_id = ?'; params.push(req.query.user_id); }
    if (req.query.status) {
      q += params.length ? ' AND' : ' WHERE';
      q += ' p.status = ?'; params.push(req.query.status);
    }
    q += ' ORDER BY p.pass_id DESC';
    const [rows] = await pool.query(q, params);
    handleFormat(res, rows, 'passes');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/passes', async (req, res) => {
  try {
    const { user_id, pass_type_id } = req.body;
    // Get pass type details
    const [[pt]] = await pool.query('SELECT * FROM pass_types WHERE pass_type_id = ?', [pass_type_id]);
    if (!pt) return res.status(400).json({ error: 'Invalid pass type' });

    const issue_date = new Date().toISOString().split('T')[0];
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + pt.duration_days);
    const expiry_date = expiry.toISOString().split('T')[0];
    const amount_paid = Number(pt.base_price) * (1 - Number(pt.discount_pct) / 100);
    const qr_text = `QR-USR${user_id}-PT${pass_type_id}-${Date.now()}`;

    const [result] = await pool.query(
      'INSERT INTO passes (user_id, pass_type_id, qr_code, issue_date, expiry_date, amount_paid) VALUES (?,?,?,?,?,?)',
      [user_id, pass_type_id, qr_text, issue_date, expiry_date, amount_paid]
    );

    // Create transaction record
    await pool.query(
      'INSERT INTO transactions (pass_id, user_id, amount, payment_method, status) VALUES (?,?,?,?,?)',
      [result.insertId, user_id, amount_paid, req.body.payment_method || 'UPI', 'SUCCESS']
    );

    // Generate QR code image
    const qr_image = await QRCode.toDataURL(qr_text);

    res.json({
      message: 'Pass purchased!',
      pass_id: result.insertId,
      qr_code: qr_text,
      qr_image,
      issue_date,
      expiry_date,
      amount_paid
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/passes/:id/renew', async (req, res) => {
  try {
    const [[pass]] = await pool.query(
      'SELECT p.*, pt.duration_days, pt.base_price, pt.discount_pct FROM passes p JOIN pass_types pt ON p.pass_type_id = pt.pass_type_id WHERE p.pass_id = ?',
      [req.params.id]
    );
    if (!pass) return res.status(404).json({ error: 'Pass not found' });

    const new_expiry = new Date();
    new_expiry.setDate(new_expiry.getDate() + pass.duration_days);
    const amount = Number(pass.base_price) * (1 - Number(pass.discount_pct) / 100);

    await pool.query(
      "UPDATE passes SET status = 'active', expiry_date = ?, amount_paid = amount_paid + ? WHERE pass_id = ?",
      [new_expiry.toISOString().split('T')[0], amount, req.params.id]
    );

    await pool.query(
      'INSERT INTO transactions (pass_id, user_id, amount, payment_method, status) VALUES (?,?,?,?,?)',
      [req.params.id, pass.user_id, amount, 'UPI', 'SUCCESS']
    );

    res.json({ message: 'Pass renewed!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/passes/:id/suspend', async (req, res) => {
  try {
    await pool.query("UPDATE passes SET status = 'suspended' WHERE pass_id = ?", [req.params.id]);
    res.json({ message: 'Pass suspended!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// USERS
// ============================================================
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT user_id, name, email, phone, user_type, created_at FROM users ORDER BY user_id');
    handleFormat(res, rows, 'users');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, email, phone, user_type } = req.body;
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, phone, user_type) VALUES (?,?,?,?,?)',
      [name, email, 'default_hash', phone, user_type || 'commuter']
    );
    res.json({ message: 'User added!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { name, email, phone, user_type } = req.body;
    await pool.query(
      'UPDATE users SET name=?, email=?, phone=?, user_type=? WHERE user_id=?',
      [name, email, phone, user_type, req.params.id]
    );
    res.json({ message: 'User updated!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE user_id = ?', [req.params.id]);
    res.json({ message: 'User deleted!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// FARES
// ============================================================
app.get('/api/fares', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT f.*, s1.station_name AS from_station, s2.station_name AS to_station
      FROM fares f
      JOIN stations s1 ON f.from_station_id = s1.station_id
      JOIN stations s2 ON f.to_station_id   = s2.station_id
      ORDER BY f.fare_id
    `);
    handleFormat(res, rows, 'fares');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/fares/calculate', async (req, res) => {
  try {
    const { from, to } = req.query;
    const [rows] = await pool.query(
      `SELECT f.fare_amount, s1.station_name AS from_station, s2.station_name AS to_station
       FROM fares f
       JOIN stations s1 ON f.from_station_id = s1.station_id
       JOIN stations s2 ON f.to_station_id   = s2.station_id
       WHERE f.from_station_id = ? AND f.to_station_id = ?`,
      [from, to]
    );
    if (rows.length === 0) {
      // Try reverse
      const [rev] = await pool.query(
        `SELECT f.fare_amount, s1.station_name AS from_station, s2.station_name AS to_station
         FROM fares f
         JOIN stations s1 ON f.from_station_id = s1.station_id
         JOIN stations s2 ON f.to_station_id   = s2.station_id
         WHERE f.from_station_id = ? AND f.to_station_id = ?`,
        [to, from]
      );
      return res.json(rev[0] || { fare_amount: 0, message: 'No fare found' });
    }
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/fares', async (req, res) => {
  try {
    const { from_station_id, to_station_id, fare_amount, zone_based } = req.body;
    const [result] = await pool.query(
      'INSERT INTO fares (from_station_id, to_station_id, fare_amount, zone_based) VALUES (?,?,?,?)',
      [from_station_id, to_station_id, fare_amount, zone_based ?? 1]
    );
    res.json({ message: 'Fare added!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/fares/:id', async (req, res) => {
  try {
    const { from_station_id, to_station_id, fare_amount, zone_based } = req.body;
    await pool.query(
      'UPDATE fares SET from_station_id=?, to_station_id=?, fare_amount=?, zone_based=? WHERE fare_id=?',
      [from_station_id, to_station_id, fare_amount, zone_based, req.params.id]
    );
    res.json({ message: 'Fare updated!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/fares/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM fares WHERE fare_id = ?', [req.params.id]);
    res.json({ message: 'Fare deleted!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// TRIP LOGS
// ============================================================
app.get('/api/trip-logs', async (req, res) => {
  try {
    let q = `
      SELECT tl.*, u.name AS user_name,
             s1.station_name AS entry_station, s2.station_name AS exit_station
      FROM trip_logs tl
      JOIN users u ON tl.user_id = u.user_id
      JOIN stations s1 ON tl.entry_station_id = s1.station_id
      LEFT JOIN stations s2 ON tl.exit_station_id = s2.station_id
    `;
    const params = [];
    const conditions = [];
    if (req.query.user_id) { conditions.push('tl.user_id = ?'); params.push(req.query.user_id); }
    if (req.query.from) { conditions.push('DATE(tl.entry_time) >= ?'); params.push(req.query.from); }
    if (req.query.to) { conditions.push('DATE(tl.entry_time) <= ?'); params.push(req.query.to); }
    if (conditions.length) q += ' WHERE ' + conditions.join(' AND ');
    q += ' ORDER BY tl.entry_time DESC';
    const [rows] = await pool.query(q, params);
    handleFormat(res, rows, 'trip_logs');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/trip-logs', async (req, res) => {
  try {
    const { pass_id, user_id, entry_station_id, exit_station_id, fare_charged } = req.body;
    const [result] = await pool.query(
      'INSERT INTO trip_logs (pass_id, user_id, entry_station_id, exit_station_id, entry_time, exit_time, fare_charged) VALUES (?,?,?,?,NOW(),?,?)',
      [pass_id, user_id, entry_station_id, exit_station_id || null, exit_station_id ? new Date() : null, fare_charged || 0]
    );
    res.json({ message: 'Trip logged!', id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// SEATS & BOOKINGS
// ============================================================
app.get('/api/seats', async (req, res) => {
  try {
    let q = 'SELECT s.*, t.train_number FROM seats s JOIN trains t ON s.train_id = t.train_id';
    const params = [];
    if (req.query.train_id) { q += ' WHERE s.train_id = ?'; params.push(req.query.train_id); }
    q += ' ORDER BY s.coach_name, s.seat_number';
    const [rows] = await pool.query(q, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/trains', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.*, r.route_name 
      FROM trains t 
      LEFT JOIN routes r ON t.route_id = r.route_id 
      ORDER BY t.train_id
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const { user_id, seat_id, pass_id, journey_date } = req.body;
    // Check seat availability
    const [[seat]] = await pool.query('SELECT * FROM seats WHERE seat_id = ?', [seat_id]);
    if (!seat || seat.status !== 'available') {
      return res.status(400).json({ error: 'Seat not available' });
    }
    // Book seat
    await pool.query("UPDATE seats SET status = 'booked' WHERE seat_id = ?", [seat_id]);
    const [result] = await pool.query(
      'INSERT INTO bookings (user_id, seat_id, pass_id, journey_date) VALUES (?,?,?,?)',
      [user_id, seat_id, pass_id || null, journey_date]
    );
    res.json({ message: 'Seat booked!', booking_id: result.insertId });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/bookings', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.*, u.name AS user_name, s.coach_name, s.seat_number, s.seat_type,
             t.train_number
      FROM bookings b
      JOIN users u ON b.user_id = u.user_id
      JOIN seats s ON b.seat_id = s.seat_id
      JOIN trains t ON s.train_id = t.train_id
      ORDER BY b.booking_id DESC
    `);
    handleFormat(res, rows, 'bookings');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// TRANSACTIONS
// ============================================================
app.get('/api/transactions', async (req, res) => {
  try {
    let q = `
      SELECT t.*, u.name AS user_name
      FROM transactions t
      JOIN users u ON t.user_id = u.user_id
    `;
    const params = [];
    const conditions = [];
    if (req.query.from) { conditions.push('DATE(t.txn_date) >= ?'); params.push(req.query.from); }
    if (req.query.to) { conditions.push('DATE(t.txn_date) <= ?'); params.push(req.query.to); }
    if (conditions.length) q += ' WHERE ' + conditions.join(' AND ');
    q += ' ORDER BY t.txn_date DESC';
    const [rows] = await pool.query(q, params);
    handleFormat(res, rows, 'transactions');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// VALIDATION LOGS
// ============================================================
app.get('/api/validation-logs', async (req, res) => {
  try {
    let q = `
      SELECT vl.*, p.qr_code, s.station_name,
             u.name AS user_name
      FROM validation_logs vl
      JOIN passes p ON vl.pass_id = p.pass_id
      JOIN stations s ON vl.station_id = s.station_id
      JOIN users u ON p.user_id = u.user_id
    `;
    const params = [];
    if (req.query.today === 'true') {
      q += ' WHERE DATE(vl.scan_time) = CURDATE()';
    }
    q += ' ORDER BY vl.scan_time DESC';
    const [rows] = await pool.query(q, params);
    handleFormat(res, rows, 'validation_logs');
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/validation-logs', async (req, res) => {
  try {
    const { pass_id, station_id } = req.body;
    // Check pass validity
    const [[pass]] = await pool.query('SELECT * FROM passes WHERE pass_id = ?', [pass_id]);
    let is_valid = 1;
    let rejection_reason = null;
    if (!pass) { is_valid = 0; rejection_reason = 'Pass not found'; }
    else if (pass.status !== 'active') { is_valid = 0; rejection_reason = 'Pass ' + pass.status; }
    else if (new Date(pass.expiry_date) < new Date()) { is_valid = 0; rejection_reason = 'Pass expired'; }

    await pool.query(
      'INSERT INTO validation_logs (pass_id, station_id, is_valid, rejection_reason) VALUES (?,?,?,?)',
      [pass_id, station_id, is_valid, rejection_reason]
    );
    res.json({ is_valid, rejection_reason, message: is_valid ? 'Valid pass!' : rejection_reason });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// NOTIFICATIONS
// ============================================================
app.get('/api/notifications', async (req, res) => {
  try {
    let q = 'SELECT * FROM notifications';
    const params = [];
    if (req.query.user_id) { q += ' WHERE user_id = ?'; params.push(req.query.user_id); }
    q += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(q, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE notif_id = ?', [req.params.id]);
    res.json({ message: 'Marked as read!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// ANALYTICS
// ============================================================
app.get('/api/analytics/dashboard', async (req, res) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS total FROM users');
    const [[activePasses]] = await pool.query("SELECT COUNT(*) AS total FROM passes WHERE status = 'active'");
    const [[stations]] = await pool.query('SELECT COUNT(*) AS total FROM stations WHERE is_active = 1');
    const [[revenue]] = await pool.query("SELECT COALESCE(SUM(amount),0) AS total FROM transactions WHERE status = 'SUCCESS'");
    const [[tripsToday]] = await pool.query('SELECT COUNT(*) AS total FROM trip_logs WHERE DATE(entry_time) = CURDATE()');
    const [[expiring]] = await pool.query("SELECT COUNT(*) AS total FROM passes WHERE status = 'active' AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)");
    const [[routes]] = await pool.query('SELECT COUNT(*) AS total FROM routes');
    const [[trains]] = await pool.query('SELECT COUNT(*) AS total FROM trains');

    res.json({
      total_users: users.total,
      active_passes: activePasses.total,
      total_stations: stations.total,
      total_revenue: revenue.total,
      trips_today: tripsToday.total,
      expiring_passes: expiring.total,
      total_routes: routes.total,
      total_trains: trains.total
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/analytics/monthly-revenue', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DATE_FORMAT(txn_date, '%Y-%m') AS month,
             SUM(amount) AS revenue,
             COUNT(txn_id) AS transactions
      FROM transactions
      WHERE status = 'SUCCESS'
      GROUP BY DATE_FORMAT(txn_date, '%Y-%m')
      ORDER BY month DESC
      LIMIT 12
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/analytics/ridership', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.station_name,
             COUNT(tl.log_id) AS total_entries
      FROM trip_logs tl
      JOIN stations s ON tl.entry_station_id = s.station_id
      GROUP BY s.station_name
      ORDER BY total_entries DESC
      LIMIT 10
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/analytics/pass-distribution', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT pt.type_name, pt.concession_type,
             COUNT(p.pass_id) AS count,
             SUM(p.amount_paid) AS revenue
      FROM passes p
      JOIN pass_types pt ON p.pass_type_id = pt.pass_type_id
      GROUP BY pt.type_name, pt.concession_type
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/analytics/revenue-comparison', async (req, res) => {
  try {
    const [[data]] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN MONTH(txn_date) = MONTH(CURDATE())
                          AND YEAR(txn_date) = YEAR(CURDATE())
                     THEN amount ELSE 0 END), 0) AS current_month,
        COALESCE(SUM(CASE WHEN MONTH(txn_date) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
                          AND YEAR(txn_date)  = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
                     THEN amount ELSE 0 END), 0) AS last_month
      FROM transactions
      WHERE status = 'SUCCESS'
    `);
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// QR CODE GENERATION
// ============================================================
app.get('/api/qr/:text', async (req, res) => {
  try {
    const qr = await QRCode.toDataURL(req.params.text);
    res.json({ qr_image: qr });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// SCHEDULES
// ============================================================
app.get('/api/schedules', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT sc.*, r.route_name, t.train_number
      FROM schedules sc
      JOIN routes r ON sc.route_id = r.route_id
      JOIN trains t ON sc.train_id = t.train_id
      ORDER BY sc.departure_time
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
// START SERVER
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚇  Metro Pass Management System running at http://localhost:${PORT}`);
});
