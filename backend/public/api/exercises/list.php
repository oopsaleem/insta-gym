<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_method('GET');
require_auth();

$db = getDB();

$muscleId    = isset($_GET['muscle_id']) && $_GET['muscle_id'] !== '' ? (int) $_GET['muscle_id'] : null;
$equipmentId = isset($_GET['equipment_id']) && $_GET['equipment_id'] !== '' ? (int) $_GET['equipment_id'] : null;
$loggingMode = in_array($_GET['logging_mode'] ?? '', ['reps', 'duration'], true) ? $_GET['logging_mode'] : null;
$query       = trim((string) ($_GET['q'] ?? ''));
$page        = max(1, (int) ($_GET['page'] ?? 1));
$limit       = min(100, max(1, (int) ($_GET['limit'] ?? 40)));
$offset      = ($page - 1) * $limit;

$where  = [];
$params = [];

if ($muscleId) {
    $where[] = 'e.muscle_id = ?';
    $params[] = $muscleId;
}
if ($loggingMode) {
    $where[] = 'e.logging_mode = ?';
    $params[] = $loggingMode;
}
if ($query !== '') {
    $where[] = localized('e', 'name') . ' LIKE ?';
    $params[] = '%' . $query . '%';
}
if ($equipmentId) {
    $where[] = 'EXISTS (SELECT 1 FROM exercise_equipment eq WHERE eq.exercise_id = e.id AND eq.equipment_id = ?)';
    $params[] = $equipmentId;
}

$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$countStmt = $db->prepare("SELECT COUNT(*) FROM exercises e {$whereSql}");
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$nameCol = localized('e', 'name');
$stmt = $db->prepare(
    "SELECT e.id, {$nameCol} AS name, e.slug, e.muscle_id, m.name AS muscle_name,
            e.exercise_type, e.logging_mode, e.gym_required, e.two_sides,
            (SELECT ei.filename FROM exercise_images ei
             WHERE ei.exercise_id = e.id ORDER BY ei.sort_order LIMIT 1) AS thumbnail
     FROM exercises e
     JOIN muscles m ON m.id = e.muscle_id
     {$whereSql}
     ORDER BY e.name
     LIMIT {$limit} OFFSET {$offset}"
);
$stmt->execute($params);

json_response([
    'exercises' => $stmt->fetchAll(),
    'total'     => $total,
    'page'      => $page,
    'limit'     => $limit,
]);
