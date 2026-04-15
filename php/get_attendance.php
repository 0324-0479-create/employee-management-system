<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isLoggedIn()) {
    sendJSONResponse(false, 'Unauthorized access');
}

$conn = getDBConnection();

$startDate = $_GET['start_date'] ?? date('Y-m-01');
$endDate = $_GET['end_date'] ?? date('Y-m-d');

if (isAdmin()) {
    $sql = "SELECT a.*, u.full_name, e.employee_code 
            FROM attendance a
            JOIN employees e ON a.employee_id = e.id
            JOIN users u ON e.user_id = u.id
            WHERE a.date BETWEEN ? AND ?
            ORDER BY a.date DESC";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ss", $startDate, $endDate);
} else {
    $userId = $_SESSION['user_id'];
    $sql = "SELECT a.*, u.full_name, e.employee_code 
            FROM attendance a
            JOIN employees e ON a.employee_id = e.id
            JOIN users u ON e.user_id = u.id
            WHERE e.user_id = ? AND a.date BETWEEN ? AND ?
            ORDER BY a.date DESC";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("iss", $userId, $startDate, $endDate);
}

$stmt->execute();
$result = $stmt->get_result();

$attendance = [];
while ($row = $result->fetch_assoc()) {
    $attendance[] = $row;
}

$stmt->close();
$conn->close();

sendJSONResponse(true, 'Attendance retrieved successfully', $attendance);
?>