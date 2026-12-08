<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
$userId=require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['ok'=>false,'message'=>'Method not allowed.'],405);
$data=request_data(); $action=(string)($data['action']??'');
$pdo=db();
try {
    if ($action==='set') {
        $pin=(string)($data['pin']??'');
        if (!preg_match('/^\d{4,6}$/',$pin)) json_response(['ok'=>false,'message'=>'PIN must contain 4 to 6 digits.'],422);
        $hash=password_hash($pin,PASSWORD_DEFAULT);
        $pdo->prepare('INSERT INTO user_settings(user_id,pin_hash) VALUES(?,?) ON DUPLICATE KEY UPDATE pin_hash=VALUES(pin_hash)')->execute([$userId,$hash]);
        json_response(['ok'=>true,'enabled'=>true]);
    }
    if ($action==='verify') {
        $pin=(string)($data['pin']??'');
        $stmt=$pdo->prepare('SELECT pin_hash FROM user_settings WHERE user_id=?'); $stmt->execute([$userId]); $hash=$stmt->fetchColumn();
        if (!$hash || !password_verify($pin,(string)$hash)) json_response(['ok'=>false,'message'=>'Incorrect PIN.'],401);
        json_response(['ok'=>true,'verified'=>true]);
    }
    if ($action==='disable') {
        $pdo->prepare('UPDATE user_settings SET pin_hash=NULL WHERE user_id=?')->execute([$userId]);
        json_response(['ok'=>true,'enabled'=>false]);
    }
    if ($action==='status') {
        $stmt=$pdo->prepare('SELECT pin_hash FROM user_settings WHERE user_id=?'); $stmt->execute([$userId]);
        json_response(['ok'=>true,'enabled'=>(bool)$stmt->fetchColumn()]);
    }
    json_response(['ok'=>false,'message'=>'Unknown PIN action.'],400);
} catch (Throwable $e) {
    error_log($e->getMessage()); json_response(['ok'=>false,'message'=>'PIN service error.'],500);
}
