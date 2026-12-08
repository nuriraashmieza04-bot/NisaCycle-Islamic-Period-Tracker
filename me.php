<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
$userId = require_login();
$stmt = db()->prepare('SELECT id,name,email,preferred_language,created_at FROM users WHERE id = ?');
$stmt->execute([$userId]);
$user = $stmt->fetch();
if (!$user) { $_SESSION = []; session_destroy(); json_response(['ok'=>false,'message'=>'Akaun tidak ditemui.'], 404); }
json_response(['ok'=>true,'user'=>$user]);
