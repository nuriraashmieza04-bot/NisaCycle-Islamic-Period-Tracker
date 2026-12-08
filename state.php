<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
$userId = require_login();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $cycle = $pdo->prepare('SELECT cycle_length, period_length, current_mode FROM cycle_settings WHERE user_id=?');
    $cycle->execute([$userId]); $c = $cycle->fetch() ?: [];
    $periodStmt = $pdo->prepare('SELECT start_date,end_date,notes FROM period_records WHERE user_id=? ORDER BY start_date');
    $periodStmt->execute([$userId]);
    $periods = array_map(static function($r) {
        $extra = [];
        if (!empty($r['notes'])) { $decoded = json_decode($r['notes'], true); if (is_array($decoded)) $extra = $decoded; }
        return array_merge(['start'=>$r['start_date'],'end'=>$r['end_date'] ?? ''], $extra);
    }, $periodStmt->fetchAll());
    $logStmt = $pdo->prepare('SELECT log_date,flow,blood_colour,pain,mood,symptoms,notes FROM daily_logs WHERE user_id=?');
    $logStmt->execute([$userId]); $logs=[];
    foreach ($logStmt->fetchAll() as $r) {
        $symptoms = json_decode((string)($r['symptoms'] ?? '[]'), true);
        $logs[$r['log_date']] = ['flow'=>$r['flow'] ?? '', 'colour'=>$r['blood_colour'] ?? '', 'pain'=>$r['pain'] ?? '', 'mood'=>$r['mood'] ?? '', 'body'=>is_array($symptoms)?$symptoms:[], 'notes'=>$r['notes'] ?? ''];
    }
    $q = $pdo->prepare("SELECT total_days FROM qada_records WHERE user_id=? AND record_type='fasting' ORDER BY id DESC LIMIT 1");
    $q->execute([$userId]); $qada = $q->fetchColumn();
    $pr = $pdo->prepare("SELECT notes FROM qada_records WHERE user_id=? AND record_type='prayer' ORDER BY id DESC LIMIT 1");
    $pr->execute([$userId]); $prayerRaw=$pr->fetchColumn(); $prayerRecords=[];
    if ($prayerRaw) { $decoded=json_decode((string)$prayerRaw,true); if (is_array($decoded)) $prayerRecords=$decoded; }
    $settings = $pdo->prepare('SELECT reminders_enabled,qada_reminder_enabled,pin_hash FROM user_settings WHERE user_id=?');
    $settings->execute([$userId]); $u=$settings->fetch() ?: [];
    json_response(['ok'=>true,'state'=>[
        'cycleLength'=>(int)($c['cycle_length'] ?? 28),
        'periodLength'=>(int)($c['period_length'] ?? 5),
        'mode'=>$c['current_mode'] ?? 'regular',
        'periods'=>$periods,'logs'=>$logs,'qada'=>(int)($qada ?: 0),
        'reminders'=>(bool)($u['reminders_enabled'] ?? false),
        'qadaReminder'=>(bool)($u['qada_reminder_enabled'] ?? false),
        'prayerRecords'=>$prayerRecords,
        'pinEnabled'=>!empty($u['pin_hash'])
    ]]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['ok'=>false,'message'=>'Method not allowed.'],405);
$data=request_data();
$pdo->beginTransaction();
try {
    $cycleLength=max(15,min(60,(int)($data['cycleLength'] ?? 28)));
    $periodLength=max(1,min(15,(int)($data['periodLength'] ?? 5)));
    $mode=(string)($data['mode'] ?? 'regular');
    $pdo->prepare('INSERT INTO cycle_settings(user_id,cycle_length,period_length,current_mode) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE cycle_length=VALUES(cycle_length),period_length=VALUES(period_length),current_mode=VALUES(current_mode)')->execute([$userId,$cycleLength,$periodLength,$mode]);

    $pdo->prepare('DELETE FROM period_records WHERE user_id=?')->execute([$userId]);
    $periodInsert=$pdo->prepare('INSERT INTO period_records(user_id,start_date,end_date,notes) VALUES(?,?,?,?)');
    foreach (($data['periods'] ?? []) as $p) {
        if (!is_array($p) || empty($p['start'])) continue;
        $start=(string)$p['start']; $end=!empty($p['end'])?(string)$p['end']:null;
        $extra=$p; unset($extra['start'],$extra['end']);
        $periodInsert->execute([$userId,$start,$end,$extra?json_encode($extra,JSON_UNESCAPED_UNICODE):null]);
    }

    $pdo->prepare('DELETE FROM daily_logs WHERE user_id=?')->execute([$userId]);
    $logInsert=$pdo->prepare('INSERT INTO daily_logs(user_id,log_date,flow,blood_colour,pain,mood,symptoms,notes) VALUES(?,?,?,?,?,?,?,?)');
    foreach (($data['logs'] ?? []) as $date=>$log) {
        if (!is_array($log)) continue;
        $logInsert->execute([$userId,(string)$date,$log['flow']??null,$log['colour']??null,$log['pain']??null,$log['mood']??null,json_encode($log['body']??[],JSON_UNESCAPED_UNICODE),$log['notes']??null]);
    }

    $qada=max(0,min(9999,(int)($data['qada'] ?? 0)));
    $pdo->prepare("DELETE FROM qada_records WHERE user_id=? AND record_type='fasting'")->execute([$userId]);
    $pdo->prepare("INSERT INTO qada_records(user_id,record_type,total_days,completed_days,notes) VALUES(?,'fasting',?,0,'NisaCycle fasting qada counter')")->execute([$userId,$qada]);

    $prayerRecords = $data['prayerRecords'] ?? [];
    if (!is_array($prayerRecords)) $prayerRecords=[];
    $prayerRecords=array_values(array_filter($prayerRecords, static fn($r)=>is_array($r) && !empty($r['date'])));
    $pdo->prepare("DELETE FROM qada_records WHERE user_id=? AND record_type='prayer'")->execute([$userId]);
    if ($prayerRecords) { $pdo->prepare("INSERT INTO qada_records(user_id,record_type,total_days,completed_days,notes) VALUES(?,'prayer',0,0,?)")->execute([$userId,json_encode($prayerRecords,JSON_UNESCAPED_UNICODE)]); }

    $pdo->prepare('INSERT INTO user_settings(user_id,reminders_enabled,qada_reminder_enabled) VALUES(?,?,?) ON DUPLICATE KEY UPDATE reminders_enabled=VALUES(reminders_enabled),qada_reminder_enabled=VALUES(qada_reminder_enabled)')->execute([$userId,!empty($data['reminders'])?1:0,!empty($data['qadaReminder'])?1:0]);
    $pdo->commit();
    json_response(['ok'=>true,'message'=>'Records saved.']);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log($e->getMessage());
    json_response(['ok'=>false,'message'=>'Unable to save records. Check your database schema.'],500);
}
json_response(['ok'=>false,'message'=>'Unsupported request.'],405);
