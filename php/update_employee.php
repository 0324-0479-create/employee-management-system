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

if (empty($data['id'])) {
    sendJSONResponse(false, 'Employee ID is required');
}

$conn = getDBConnection();

$stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ? WHERE id = ?");
$stmt->bind_param("ssi", $data['full_name'], $data['email'], $data['id']);
$stmt->execute();
$stmt->close();

$stmt = $conn->prepare("UPDATE employees SET position = ?, department = ?, contact_number = ?, salary = ? WHERE user_id = ?");
$stmt->bind_param("sssdi", $data['position'], $data['department'], $data['contact_number'], $data['salary'], $data['id']);

if ($stmt->execute()) {
    logActivity($_SESSION['user_id'], 'Update Employee', "Updated employee ID: {$data['id']}");
    $stmt->close();
    $conn->close();
    sendJSONResponse(true, 'Employee updated successfully');
} else {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Failed to update employee: ' . $stmt->error);
}
?>