CREATE DATABASE IF NOT EXISTS garage_db;
USE garage_db;

CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    licence_plate VARCHAR(50) NOT NULL UNIQUE,
    vehicle_type VARCHAR(100) NOT NULL,
    vehicle_model VARCHAR(100) NOT NULL,
    year_of_manufacture INT NOT NULL,
    owner_name VARCHAR(255) NOT NULL,
    owner_contact VARCHAR(100) NOT NULL,
    user_id INT,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS technicians (
    tech_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(255) NOT NULL,
    assigned_tasks TEXT
);

CREATE TABLE IF NOT EXISTS services (
    s_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT,
    s_description TEXT NOT NULL,
    service_cost DECIMAL(10, 2) NOT NULL,
    service_date DATE NOT NULL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
    paymentID INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT,
    s_id INT,
    PaymentAmount DECIMAL(10, 2) NOT NULL,
    PaymentDate DATE NOT NULL,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (s_id) REFERENCES services(s_id) ON DELETE CASCADE
);

-- Insert initial data
INSERT IGNORE INTO users (user_id, username, password) VALUES (1, 'john', '123456');
INSERT IGNORE INTO vehicles (vehicle_id, licence_plate, vehicle_type, vehicle_model, year_of_manufacture, owner_name, owner_contact, user_id) 
VALUES (1, 'RAD123A', 'Car', 'Toyota Corolla', 2020, 'John Doe', '0780000000', 1);
INSERT IGNORE INTO technicians (tech_id, name, role, assigned_tasks) 
VALUES (1, 'Eric Mechanic', 'Engine Technician', 'Oil change and engine repair');
INSERT IGNORE INTO services (s_id, vehicle_id, s_description, service_cost, service_date) 
VALUES (1, 1, 'Oil change', 40.00, '2026-05-09');
INSERT IGNORE INTO payments (paymentID, vehicle_id, s_id, PaymentAmount, PaymentDate) 
VALUES (1, 1, 1, 40.00, '2026-05-09');
