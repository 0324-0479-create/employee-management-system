<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isLoggedIn()) {
    sendJSONResponse(false, 'Unauthorized access');
}

$conn = getDBConnection();

if (isAdmin()) {
    $sql = "SELECT u.id, u.full_name, u.email, u.role, u.created_at,
            e.employee_code, e.position, e.department, e.contact_number, 
            e.hire_date, e.salary, e.status
            FROM users u
            LEFT JOIN employees e ON u.id = e.user_id
            WHERE u.role = 'employee'";
    $result = $conn->query($sql);
} else {
    $userId = $_SESSION['user_id'];
    $sql = "SELECT u.id, u.full_name, u.email, u.role, u.created_at,
            e.employee_code, e.position, e.department, e.contact_number, 
            e.hire_date, e.salary, e.status
            FROM users u
            LEFT JOIN employees e ON u.id = e.user_id
            WHERE u.id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
}

$employees = [];
while ($row = $result->fetch_assoc()) {
    $employees[] = $row;
}

if (isset($stmt)) $stmt->close();
$conn->close();

sendJSONResponse(true, 'Employees retrieved successfully', $employees);
?>