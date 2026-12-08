<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['ok'=>false,'message'=>'Method not allowed.'], 405);
$data = request_data();
$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');
$lang = (($data['language'] ?? 'en') === 'bm') ? 'bm' : 'en';
if ($name === '' || mb_strlen($name) > 100) json_response(['ok'=>false,'message'=>'Nama diperlukan (maksimum 100 aksara).'], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) json_response(['ok'=>false,'message'=>'Alamat e-mel tidak sah.'], 422);
if (strlen($password) < 8) json_response(['ok'=>false,'message'=>'Kata laluan mestilah sekurang-kurangnya 8 aksara.'], 422);
try {
    $pdo = db();
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('INSERT INTO users (name,email,password_hash,preferred_language) VALUES (?,?,?,?)');
    $stmt->execute([$name,$email,password_hash($password, PASSWORD_DEFAULT),$lang]);
    $id = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO user_profiles (user_id,display_name) VALUES (?,?)')->execute([$id,$name]);
    $pdo->prepare('INSERT INTO cycle_settings (user_id) VALUES (?)')->execute([$id]);
    $pdo->prepare('INSERT INTO user_settings (user_id) VALUES (?)')->execute([$id]);
    $pdo->commit();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $id;
    json_response(['ok'=>true,'message'=>'Akaun berjaya dicipta.','user'=>['id'=>$id,'name'=>$name,'email'=>$email,'language'=>$lang]], 201);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    if ($e->getCode() === '23000') json_response(['ok'=>false,'message'=>'E-mel ini sudah didaftarkan.'], 409);
    error_log($e->getMessage());
    json_response(['ok'=>false,'message'=>'Tidak dapat mencipta akaun. Semak konfigurasi database.'], 500);
}
