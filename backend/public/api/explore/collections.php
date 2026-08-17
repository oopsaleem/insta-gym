<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();

$collStmt = $db->query(
    'SELECT id, name, slug, description, is_sport, sort_order
     FROM program_collections ORDER BY is_sport, sort_order'
);
$collections = $collStmt->fetchAll();

$progStmt = $db->prepare(
    'SELECT p.id, p.name, p.description, p.experience, p.avg_duration_min,
            p.times_per_week, p.color, p.sort_order,
            (SELECT COUNT(*) FROM program_days pd WHERE pd.program_id = p.id) AS day_count,
            (SELECT COUNT(*) FROM program_exercises pe
             JOIN program_days pd2 ON pd2.id = pe.program_day_id
             WHERE pd2.program_id = p.id) AS exercise_count
     FROM programs p
     WHERE p.collection_id = ? AND p.is_professional = 1
     ORDER BY p.sort_order'
);

$byCollection = [];
foreach ($collections as $c) {
    $progStmt->execute([$c['id']]);
    $byCollection[$c['id']] = $progStmt->fetchAll();
}

$home = [];
$sports = [];
foreach ($collections as $c) {
    $entry = $c;
    $entry['programs'] = $byCollection[$c['id']];
    if ((int) $c['is_sport'] === 1) {
        $sports[] = $entry;
    } else {
        $home[] = $entry;
    }
}

json_response(['collections' => $home, 'sports' => $sports]);
