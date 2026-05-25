const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();

app.use(cors());
app.use(express.json());

// MySQL connection pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'garage_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.get('/', (req, res) => {
  res.json({ message: 'Garage CRUD API with MySQL is running' });
});

// Users
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }
    res.json({ message: 'Login successful', user: rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/users/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.post('/users', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const [existing] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    const [result] = await pool.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, password]);
    const user = { user_id: result.insertId, username, password };
    res.status(201).json({ message: 'User created successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.put('/users/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  try {
    const [existingUser] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
    if (existingUser.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (username) {
      const [existingUsername] = await pool.query('SELECT * FROM users WHERE username = ? AND user_id != ?', [username, id]);
      if (existingUsername.length > 0) {
        return res.status(409).json({ message: 'Username already exists' });
      }
    }

    const updatedUsername = username || existingUser[0].username;
    const updatedPassword = password || existingUser[0].password;

    await pool.query('UPDATE users SET username = ?, password = ? WHERE user_id = ?', [updatedUsername, updatedPassword, id]);
    res.json({ message: 'User updated successfully', user: { user_id: id, username: updatedUsername, password: updatedPassword } });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.delete('/users/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existingUser] = await pool.query('SELECT * FROM users WHERE user_id = ?', [id]);
    if (existingUser.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await pool.query('DELETE FROM users WHERE user_id = ?', [id]);
    res.json({ message: 'User deleted successfully', user: existingUser[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

// Vehicles
app.get('/vehicles', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM vehicles');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/vehicles/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.post('/vehicles', async (req, res) => {
  const {
    licence_plate,
    vehicle_type,
    vehicle_model,
    year_of_manufacture,
    owner_name,
    owner_contact,
    user_id,
  } = req.body;

  if (!licence_plate || !vehicle_type || !vehicle_model || !year_of_manufacture || !owner_name || !owner_contact) {
    return res.status(400).json({
      message: 'Licence plate, vehicle type, vehicle model, year, owner name, and owner contact are required',
    });
  }

  try {
    const [existing] = await pool.query('SELECT * FROM vehicles WHERE licence_plate = ?', [licence_plate]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Licence plate already exists' });
    }

    if (user_id) {
      const [user] = await pool.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
      if (user.length === 0) {
        return res.status(400).json({ message: 'User does not exist' });
      }
    }

    const [result] = await pool.query(
      'INSERT INTO vehicles (licence_plate, vehicle_type, vehicle_model, year_of_manufacture, owner_name, owner_contact, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [licence_plate, vehicle_type, vehicle_model, year_of_manufacture, owner_name, owner_contact, user_id || null]
    );

    const vehicle = {
      vehicle_id: result.insertId,
      licence_plate,
      vehicle_type,
      vehicle_model,
      year_of_manufacture,
      owner_name,
      owner_contact,
      user_id: user_id || null,
    };
    res.status(201).json({ message: 'Vehicle created successfully', vehicle });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.put('/vehicles/:id', async (req, res) => {
  const { id } = req.params;
  const {
    licence_plate,
    vehicle_type,
    vehicle_model,
    year_of_manufacture,
    owner_name,
    owner_contact,
    user_id,
  } = req.body;

  try {
    const [existingVehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [id]);
    if (existingVehicle.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    if (licence_plate) {
      const [existingPlate] = await pool.query('SELECT * FROM vehicles WHERE licence_plate = ? AND vehicle_id != ?', [licence_plate, id]);
      if (existingPlate.length > 0) {
        return res.status(409).json({ message: 'Licence plate already exists' });
      }
    }

    if (user_id) {
      const [user] = await pool.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
      if (user.length === 0) {
        return res.status(400).json({ message: 'User does not exist' });
      }
    }

    const v = existingVehicle[0];
    const updated = {
      licence_plate: licence_plate || v.licence_plate,
      vehicle_type: vehicle_type || v.vehicle_type,
      vehicle_model: vehicle_model || v.vehicle_model,
      year_of_manufacture: year_of_manufacture || v.year_of_manufacture,
      owner_name: owner_name || v.owner_name,
      owner_contact: owner_contact || v.owner_contact,
      user_id: user_id === undefined ? v.user_id : user_id,
    };

    await pool.query(
      'UPDATE vehicles SET licence_plate = ?, vehicle_type = ?, vehicle_model = ?, year_of_manufacture = ?, owner_name = ?, owner_contact = ?, user_id = ? WHERE vehicle_id = ?',
      [updated.licence_plate, updated.vehicle_type, updated.vehicle_model, updated.year_of_manufacture, updated.owner_name, updated.owner_contact, updated.user_id, id]
    );

    res.json({ message: 'Vehicle updated successfully', vehicle: { vehicle_id: id, ...updated } });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.delete('/vehicles/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existingVehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [id]);
    if (existingVehicle.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    const [services] = await pool.query('SELECT * FROM services WHERE vehicle_id = ?', [id]);
    if (services.length > 0) {
      return res.status(409).json({ message: 'Cannot delete vehicle with services' });
    }

    const [payments] = await pool.query('SELECT * FROM payments WHERE vehicle_id = ?', [id]);
    if (payments.length > 0) {
      return res.status(409).json({ message: 'Cannot delete vehicle with payments' });
    }

    await pool.query('DELETE FROM vehicles WHERE vehicle_id = ?', [id]);
    res.json({ message: 'Vehicle deleted successfully', vehicle: existingVehicle[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

// Technicians
app.get('/technicians', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM technicians');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/technicians/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM technicians WHERE tech_id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.post('/technicians', async (req, res) => {
  const { name, role, assigned_tasks } = req.body;

  if (!name || !role) {
    return res.status(400).json({ message: 'Name and role are required' });
  }

  try {
    const [result] = await pool.query('INSERT INTO technicians (name, role, assigned_tasks) VALUES (?, ?, ?)', [name, role, assigned_tasks || '']);
    const technician = { tech_id: result.insertId, name, role, assigned_tasks: assigned_tasks || '' };
    res.status(201).json({ message: 'Technician created successfully', technician });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.put('/technicians/:id', async (req, res) => {
  const { id } = req.params;
  const { name, role, assigned_tasks } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM technicians WHERE tech_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Technician not found' });
    }

    const updated = {
      name: name || existing[0].name,
      role: role || existing[0].role,
      assigned_tasks: assigned_tasks === undefined ? existing[0].assigned_tasks : assigned_tasks,
    };

    await pool.query('UPDATE technicians SET name = ?, role = ?, assigned_tasks = ? WHERE tech_id = ?', [updated.name, updated.role, updated.assigned_tasks, id]);
    res.json({ message: 'Technician updated successfully', technician: { tech_id: id, ...updated } });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.delete('/technicians/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await pool.query('SELECT * FROM technicians WHERE tech_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Technician not found' });
    }

    await pool.query('DELETE FROM technicians WHERE tech_id = ?', [id]);
    res.json({ message: 'Technician deleted successfully', technician: existing[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

// Services
app.get('/services', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM services');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/services/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM services WHERE s_id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.post('/services', async (req, res) => {
  const { vehicle_id, s_description, service_cost, service_date } = req.body;

  if (!vehicle_id || !s_description || service_cost === undefined || !service_date) {
    return res.status(400).json({
      message: 'Vehicle ID, service description, service cost, and service date are required',
    });
  }

  try {
    const [vehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
    if (vehicle.length === 0) {
      return res.status(400).json({ message: 'Vehicle does not exist' });
    }

    const [result] = await pool.query(
      'INSERT INTO services (vehicle_id, s_description, service_cost, service_date) VALUES (?, ?, ?, ?)',
      [vehicle_id, s_description, service_cost, service_date]
    );

    const service = { s_id: result.insertId, vehicle_id, s_description, service_cost, service_date };
    res.status(201).json({ message: 'Service created successfully', service });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.put('/services/:id', async (req, res) => {
  const { id } = req.params;
  const { vehicle_id, s_description, service_cost, service_date } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM services WHERE s_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (vehicle_id) {
      const [vehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
      if (vehicle.length === 0) {
        return res.status(400).json({ message: 'Vehicle does not exist' });
      }
    }

    const updated = {
      vehicle_id: vehicle_id || existing[0].vehicle_id,
      s_description: s_description || existing[0].s_description,
      service_cost: service_cost === undefined ? existing[0].service_cost : service_cost,
      service_date: service_date || existing[0].service_date,
    };

    await pool.query(
      'UPDATE services SET vehicle_id = ?, s_description = ?, service_cost = ?, service_date = ? WHERE s_id = ?',
      [updated.vehicle_id, updated.s_description, updated.service_cost, updated.service_date, id]
    );

    res.json({ message: 'Service updated successfully', service: { s_id: id, ...updated } });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.delete('/services/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await pool.query('SELECT * FROM services WHERE s_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const [payments] = await pool.query('SELECT * FROM payments WHERE s_id = ?', [id]);
    if (payments.length > 0) {
      return res.status(409).json({ message: 'Cannot delete service with payments' });
    }

    await pool.query('DELETE FROM services WHERE s_id = ?', [id]);
    res.json({ message: 'Service deleted successfully', service: existing[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

// Payments
app.get('/payments', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM payments');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.get('/payments/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM payments WHERE paymentID = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.post('/payments', async (req, res) => {
  const { vehicle_id, s_id, PaymentAmount, PaymentDate } = req.body;

  if (!vehicle_id || !s_id || PaymentAmount === undefined || !PaymentDate) {
    return res.status(400).json({
      message: 'Vehicle ID, service ID, payment amount, and payment date are required',
    });
  }

  try {
    const [vehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
    if (vehicle.length === 0) {
      return res.status(400).json({ message: 'Vehicle does not exist' });
    }

    const [service] = await pool.query('SELECT * FROM services WHERE s_id = ?', [s_id]);
    if (service.length === 0) {
      return res.status(400).json({ message: 'Service does not exist' });
    }

    const [result] = await pool.query(
      'INSERT INTO payments (vehicle_id, s_id, PaymentAmount, PaymentDate) VALUES (?, ?, ?, ?)',
      [vehicle_id, s_id, PaymentAmount, PaymentDate]
    );

    const payment = { paymentID: result.insertId, vehicle_id, s_id, PaymentAmount, PaymentDate };
    res.status(201).json({ message: 'Payment created successfully', payment });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.put('/payments/:id', async (req, res) => {
  const { id } = req.params;
  const { vehicle_id, s_id, PaymentAmount, PaymentDate } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM payments WHERE paymentID = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (vehicle_id) {
      const [vehicle] = await pool.query('SELECT * FROM vehicles WHERE vehicle_id = ?', [vehicle_id]);
      if (vehicle.length === 0) {
        return res.status(400).json({ message: 'Vehicle does not exist' });
      }
    }

    if (s_id) {
      const [service] = await pool.query('SELECT * FROM services WHERE s_id = ?', [s_id]);
      if (service.length === 0) {
        return res.status(400).json({ message: 'Service does not exist' });
      }
    }

    const updated = {
      vehicle_id: vehicle_id || existing[0].vehicle_id,
      s_id: s_id || existing[0].s_id,
      PaymentAmount: PaymentAmount === undefined ? existing[0].PaymentAmount : PaymentAmount,
      PaymentDate: PaymentDate || existing[0].PaymentDate,
    };

    await pool.query(
      'UPDATE payments SET vehicle_id = ?, s_id = ?, PaymentAmount = ?, PaymentDate = ? WHERE paymentID = ?',
      [updated.vehicle_id, updated.s_id, updated.PaymentAmount, updated.PaymentDate, id]
    );

    res.json({ message: 'Payment updated successfully', payment: { paymentID: id, ...updated } });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

app.delete('/payments/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await pool.query('SELECT * FROM payments WHERE paymentID = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    await pool.query('DELETE FROM payments WHERE paymentID = ?', [id]);
    res.json({ message: 'Payment deleted successfully', payment: existing[0] });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error: error.message });
  }
});

module.exports = app;
