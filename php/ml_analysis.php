<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isAdmin()) {
    sendJSONResponse(false, 'Unauthorized access');
}

$conn = getDBConnection();

$sql = "SELECT e.id, u.full_name, COUNT(a.id) as total_days,
        SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
        SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) as late_days,
        SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days
        FROM employees e
        JOIN users u ON e.user_id = u.id
        LEFT JOIN attendance a ON e.id = a.employee_id 
            AND a.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY e.id, u.full_name";

$result = $conn->query($sql);

$analysis = [];
$anomalies = [];

while ($row = $result->fetch_assoc()) {
    $total = $row['total_days'] ?: 1;
    $attendanceRate = ($row['present_days'] / $total) * 100;
    $lateRate = ($row['late_days'] / $total) * 100;
    
    // ML Performance Score
    $performanceScore = ($attendanceRate * 0.6) + ((100 - $lateRate) * 0.4);
    
    if ($performanceScore >= 85) {
        $level = 'High';
    } elseif ($performanceScore >= 60) {
        $level = 'Medium';
    } else {
        $level = 'Low';
    }
    
    // Anomaly Detection
    if ($row['late_days'] >= 5) {
        $anomalies[] = [
            'employee_id' => $row['id'],
            'employee_name' => $row['full_name'],
            'type' => 'Frequent Late Arrivals',
            'description' => "Employee has {$row['late_days']} late arrivals in last 30 days",
            'severity' => 'medium'
        ];
    }
    
    if ($row['absent_days'] >= 3) {
        $anomalies[] = [
            'employee_id' => $row['id'],
            'employee_name' => $row['full_name'],
            'type' => 'High Absenteeism',
            'description' => "Employee has {$row['absent_days']} absences in last 30 days",
            'severity' => 'high'
        ];
    }
    
    // Save to database
    $stmt = $conn->prepare("INSERT INTO performance_evaluations 
        (employee_id, evaluation_date, attendance_score, overall_score, performance_level) 
        VALUES (?, CURDATE(), ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
        attendance_score = VALUES(attendance_score),
        overall_score = VALUES(overall_score),
        performance_level = VALUES(performance_level)");
    
    $attScore = round($attendanceRate);
    $stmt->bind_param("iids", $row['id'], $attScore, $performanceScore, $level);
    $stmt->execute();
    $stmt->close();
    
    $analysis[] = [
        'employee_id' => $row['id'],
        'employee_name' => $row['full_name'],
        'attendance_rate' => round($attendanceRate, 2),
        'late_rate' => round($lateRate, 2),
        'performance_score' => round($performanceScore, 2),
        'performance_level' => $level
    ];
}

foreach ($anomalies as $anomaly) {
    $stmt = $conn->prepare("INSERT INTO anomalies (employee_id, anomaly_type, description) 
                          VALUES (?, ?, ?)");
    $stmt->bind_param("iss", $anomaly['employee_id'], $anomaly['type'], $anomaly['description']);
    $stmt->execute();
    $stmt->close();
}

$conn->close();

sendJSONResponse(true, 'ML Analysis completed', [
    'performance_analysis' => $analysis,
    'anomalies_detected' => $anomalies,
    'total_analyzed' => count($analysis)
]);
?>