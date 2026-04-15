<?php
require_once 'config.php';

header('Content-Type: application/json');

startSecureSession();

if (isset($_SESSION['user_id'])) {
    logActivity($_SESSION['user_id'], 'Logout', 'User logged out');
}

$_SESSION = array();

if (isset($_COOKIE[session_name()])) {
    setcookie(session_name(), '', time() - 3600, '/');
}

session_destroy();

sendJSONResponse(true, 'Logout successful');
?>