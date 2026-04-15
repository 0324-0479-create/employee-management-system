<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isAdmin()) {
    sendJSONResponse(false, 'Unauthorized access');
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJSONResponse(false, 'Invalid request method');
}

$data = json_decode(file_get_contents('php://input'), true);

$required = ['full_name', 'email', 'position', 'department'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        sendJSONResponse(false, "Field '$field' is required");
    }
}

$conn = getDBConnection();

$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $data['email']);
$stmt->execute();
if ($stmt->get_result()->num_rows > 0) {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Email already exists');
}
$stmt->close();

$tempPassword = bin2hex(random_bytes(4));
$hashedPassword = password_hash($tempPassword, PASSWORD_DEFAULT);

$stmt = $conn->prepare("INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, 'employee')");
$stmt->bind_param("sss", $data['full_name'], $data['email'], $hashedPassword);

if (!$stmt->execute()) {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Failed to create user: ' . $stmt->error);
}

$userId = $stmt->insert_id;
$stmt->close();

$contact = $data['contact_number'] ?? '';
$hireDate = $data['hire_date'] ?? date('Y-m-d');
$salary = $data['salary'] ?? 0;

$stmt = $conn->prepare("INSERT INTO employees (user_id, employee_code, position, department, contact_number, hire_date, salary) VALUES (?, CONCAT('EMP', LPAD(?, 3, '0')), ?, ?, ?, ?, ?)");
$stmt->bind_param("issssd", $userId, $userId, $data['position'], $data['department'], $contact, $hireDate, $salary);

if ($stmt->execute()) {
    logActivity($_SESSION['user_id'], 'Add Employee', "Added employee: {$data['full_name']}");
    $stmt->close();
    $conn->close();
    sendJSONResponse(true, "Employee added successfully! Temporary password: $tempPassword");
} else {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Failed to add employee details: ' . $stmt->error);
}
?>