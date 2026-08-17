<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();

$collNameCol = localized('program_collections', 'name');
$collDescCol = localized('program_collections', 'description');
$collStmt = $db->query(
    "SELECT id, {$collNameCol} AS name, slug, {$collDescCol} AS description, is_sport, sort_order
     FROM program_collections ORDER BY is_sport, sort_order"
);
$collections = $collStmt->fetchAll();

$progNameCol = localized('p', 'name');
$progDescCol = localized('p', 'description');
$progStmt = $db->prepare(
    "SELECT p.id, {$progNameCol} AS name, {$progDescCol} AS description, p.experience, p.avg_duration_min,
            p.times_per_week, p.color, p.sort_order,
            (SELECT COUNT(*) FROM program_days pd WHERE pd.program_id = p.id) AS day_count,
            (SELECT COUNT(*) FROM program_exercises pe
             JOIN program_days pd2 ON pd2.id = pe.program_day_id
             WHERE pd2.program_id = p.id) AS exercise_count
     FROM programs p
     WHERE p.collection_id = ? AND p.is_professional = 1
     ORDER BY p.sort_order"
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

$programSummarySql =
    "%1\$s.id AS %2\$s_id, " . localized('%1$s', 'name') . " AS %2\$s_name, %1\$s.experience AS %2\$s_experience,
     %1\$s.avg_duration_min AS %2\$s_avg_duration_min, %1\$s.times_per_week AS %2\$s_times_per_week,
     %1\$s.color AS %2\$s_color";

$comboCollNameCol = localized('col', 'name');
$comboStmt = $db->query(
    "SELECT pc.id, pc.collection_id, {$comboCollNameCol} AS collection_name, pc.sort_order,
            " . sprintf($programSummarySql, 'a', 'a') . ',
            ' . sprintf($programSummarySql, 'b', 'b') . '
     FROM program_combos pc
     JOIN programs a ON a.id = pc.program_a_id
     JOIN programs b ON b.id = pc.program_b_id
     JOIN program_collections col ON col.id = pc.collection_id
     ORDER BY col.sort_order, pc.collection_id, pc.sort_order'
);

$greatTogether = [];
foreach ($comboStmt->fetchAll() as $row) {
    $cid = (int) $row['collection_id'];
    if (!isset($greatTogether[$cid])) {
        $greatTogether[$cid] = [
            'collection_id'   => $cid,
            'collection_name' => $row['collection_name'],
            'combos'          => [],
        ];
    }
    $durationA = $row['a_avg_duration_min'] !== null ? (int) $row['a_avg_duration_min'] : null;
    $durationB = $row['b_avg_duration_min'] !== null ? (int) $row['b_avg_duration_min'] : null;
    $timesA    = $row['a_times_per_week'] !== null ? (int) $row['a_times_per_week'] : 0;
    $timesB    = $row['b_times_per_week'] !== null ? (int) $row['b_times_per_week'] : 0;

    $greatTogether[$cid]['combos'][] = [
        'id'               => (int) $row['id'],
        'avg_duration_min' => ($durationA !== null && $durationB !== null) ? (int) round(($durationA + $durationB) / 2) : ($durationA ?? $durationB),
        'times_per_week'   => $timesA + $timesB,
        'program_a'        => [
            'id' => (int) $row['a_id'], 'name' => $row['a_name'], 'experience' => (int) $row['a_experience'],
            'avg_duration_min' => $durationA, 'times_per_week' => $timesA ?: null, 'color' => (int) $row['a_color'],
        ],
        'program_b'        => [
            'id' => (int) $row['b_id'], 'name' => $row['b_name'], 'experience' => (int) $row['b_experience'],
            'avg_duration_min' => $durationB, 'times_per_week' => $timesB ?: null, 'color' => (int) $row['b_color'],
        ],
    ];
}

json_response(['collections' => $home, 'sports' => $sports, 'great_together' => array_values($greatTogether)]);
