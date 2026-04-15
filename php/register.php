<?php
require_once 'config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJSONResponse(false, 'Invalid request method');
}

$data = json_decode(file_get_contents('php://input'), true);
$fullName = $data['full_name'] ?? '';
$email = $data['email'] ?? '';
$password = $data['password'] ?? '';
$confirmPassword = $data['confirm_password'] ?? '';

if (empty($fullName) || empty($email) || empty($password)) {
    sendJSONResponse(false, 'All fields are required');
}

if ($password !== $confirmPassword) {
    sendJSONResponse(false, 'Passwords do not match');
}

if (strlen($password) < 6) {
    sendJSONResponse(false, 'Password must be at least 6 characters');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJSONResponse(false, 'Invalid email format');
}

$conn = getDBConnection();

$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
if ($stmt->get_result()->num_rows > 0) {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Email already registered');
}
$stmt->close();

$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

$stmt = $conn->prepare("INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, 'employee')");
$stmt->bind_param("sss", $fullName, $email, $hashedPassword);

if ($stmt->execute()) {
    $userId = $stmt->insert_id;
    
    $empStmt = $conn->prepare("INSERT INTO employees (user_id, employee_code) VALUES (?, CONCAT('EMP', LPAD(?, 3, '0')))");
    $empStmt->bind_param("ii", $userId, $userId);
    $empStmt->execute();
    $empStmt->close();
    
    $stmt->close();
    $conn->close();
    
    sendJSONResponse(true, 'Registration successful! Please login.');
} else {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Registration failed: ' . $stmt->error);
}
?>