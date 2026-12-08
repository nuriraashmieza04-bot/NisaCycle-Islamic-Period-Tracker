<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['ok'=>false,'message'=>'Method not allowed.'], 405);
$data = request_data();
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') json_response(['ok'=>false,'message'=>'Sila masukkan e-mel dan kata laluan.'], 422);
try {
    $stmt = db()->prepare('SELECT id,name,email,password_hash,preferred_language FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) json_response(['ok'=>false,'message'=>'E-mel atau kata laluan tidak tepat.'], 401);
    if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT),$user['id']]);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$user['id'];
    unset($user['password_hash']);
    json_response(['ok'=>true,'message'=>'Log masuk berjaya.','user'=>$user]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    json_response(['ok'=>false,'message'=>'Ralat server. Sila cuba lagi.'], 500);
}
