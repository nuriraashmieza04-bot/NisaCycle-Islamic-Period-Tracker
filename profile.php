<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
$userId = require_login();
$pdo = db();
$uploadDir = dirname(__DIR__, 2) . '/uploads/avatars';
$publicPrefix = '../../uploads/avatars/';
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt=$pdo->prepare('SELECT profile_picture FROM user_profiles WHERE user_id=?');
    $stmt->execute([$userId]);
    json_response(['ok'=>true,'picture'=>$stmt->fetchColumn() ?: null]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['ok'=>false,'message'=>'Method not allowed.'],405);
$action=(string)($_POST['action'] ?? 'upload');
$stmt=$pdo->prepare('SELECT profile_picture FROM user_profiles WHERE user_id=?');
$stmt->execute([$userId]);
$old=$stmt->fetchColumn() ?: null;
if ($action === 'remove') {
    $pdo->prepare('UPDATE user_profiles SET profile_picture=NULL WHERE user_id=?')->execute([$userId]);
    if ($old) { $oldPath=dirname(__DIR__,2).'/'.ltrim($old,'/'); if (is_file($oldPath)) @unlink($oldPath); }
    json_response(['ok'=>true,'picture'=>null]);
}
if (!isset($_FILES['picture']) || $_FILES['picture']['error'] !== UPLOAD_ERR_OK) json_response(['ok'=>false,'message'=>'Pilih gambar yang sah untuk dimuat naik.'],422);
$file=$_FILES['picture'];
if ($file['size'] > 3*1024*1024) json_response(['ok'=>false,'message'=>'Saiz gambar maksimum ialah 3 MB.'],413);
$info=@getimagesize($file['tmp_name']);
if (!$info || !in_array($info['mime'],['image/jpeg','image/png','image/webp'],true)) json_response(['ok'=>false,'message'=>'Format dibenarkan: JPG, PNG atau WEBP.'],422);
$ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$info['mime']];
if (!is_dir($uploadDir) && !mkdir($uploadDir,0755,true) && !is_dir($uploadDir)) json_response(['ok'=>false,'message'=>'Folder gambar tidak dapat dicipta.'],500);
$name='user_'.$userId.'_'.bin2hex(random_bytes(8)).'.'.$ext;
if (!move_uploaded_file($file['tmp_name'],$uploadDir.'/'.$name)) json_response(['ok'=>false,'message'=>'Gambar gagal disimpan.'],500);
$relative='uploads/avatars/'.$name;
$pdo->prepare('UPDATE user_profiles SET profile_picture=? WHERE user_id=?')->execute([$relative,$userId]);
if ($old) { $oldPath=dirname(__DIR__,2).'/'.ltrim($old,'/'); if (is_file($oldPath)) @unlink($oldPath); }
json_response(['ok'=>true,'picture'=>$relative]);
json_response(['ok'=>false,'message'=>'Unsupported request.'],405);
