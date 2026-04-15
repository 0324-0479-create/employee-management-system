<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isAdmin()) {
    sendJSONResponse(false, 'Unauthorized access');
}

$backupDir = '../backups/';
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0755, true);
}

$filename = 'backup_' . date('Y-m-d_H-i-s') . '.sql';
$filepath = $backupDir . $filename;

$conn = getDBConnection();
$tables = [];
$result = $conn->query("SHOW TABLES");
while ($row = $result->fetch_array()) {
    $tables[] = $row[0];
}

$backupSQL = "-- Employee Management System Backup\n";
$backupSQL .= "-- Generated: " . date('Y-m-d H:i:s') . "\n";
$backupSQL .= "-- Database: " . DB_NAME . "\n\n";

foreach ($tables as $table) {
    $result = $conn->query("SHOW CREATE TABLE $table");
    $row = $result->fetch_assoc();
    $backupSQL .= "\n" . $row['Create Table'] . ";\n\n";
    
    $result = $conn->query("SELECT * FROM $table");
    while ($row = $result->fetch_assoc()) {
        $columns = implode(", ", array_keys($row));
        $values = implode("', '", array_map([$conn, 'real_escape_string'], array_values($row)));
        $backupSQL .= "INSERT INTO $table ($columns) VALUES ('$values');\n";
    }
    $backupSQL .= "\n";
}

$conn->close();

if (file_put_contents($filepath, $backupSQL)) {
    logActivity($_SESSION['user_id'], 'Database Backup', "Created backup: $filename");
    
    sendJSONResponse(true, 'Backup created successfully', [
        'filename' => $filename,
        'filepath' => $filepath,
        'size' => filesize($filepath),
        'timestamp' => date('Y-m-d H:i:s')
    ]);
} else {
    sendJSONResponse(false, 'Failed to create backup file');
}
?>