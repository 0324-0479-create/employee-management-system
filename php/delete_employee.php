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

$stmt = $conn->prepare("SELECT full_name FROM users WHERE id = ?");
$stmt->bind_param("i", $data['id']);
$stmt->execute();
$result = $stmt->get_result();
$employee = $result->fetch_assoc();
$stmt->close();

if (!$employee) {
    $conn->close();
    sendJSONResponse(false, 'Employee not found');
}

$stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
$stmt->bind_param("i", $data['id']);

if ($stmt->execute()) {
    logActivity($_SESSION['user_id'], 'Delete Employee', "Deleted employee: {$employee['full_name']}");
    $stmt->close();
    $conn->close();
    sendJSONResponse(true, 'Employee deleted successfully');
} else {
    $stmt->close();
    $conn->close();
    sendJSONResponse(false, 'Failed to delete employee: ' . $stmt->error);
}
?>