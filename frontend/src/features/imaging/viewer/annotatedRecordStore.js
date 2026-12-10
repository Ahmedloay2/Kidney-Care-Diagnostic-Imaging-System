const STORAGE_KEY = 'nephrocare_annotated_records_v1';

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAll(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function getAnnotatedRecordsForStudy(studyUid) {
  if (!studyUid) return [];
  const all = readAll();
  return Array.isArray(all[studyUid]) ? all[studyUid] : [];
}

export function saveAnnotatedRecordForStudy(studyUid, record) {
  const all = readAll();
  const current = Array.isArray(all[studyUid]) ? all[studyUid] : [];
  const next = [
    {
      id: `snap-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...record,
    },
    ...current,
  ];
  all[studyUid] = next;
  writeAll(all);
  return next;
}

export function deleteAnnotatedRecordForStudy(studyUid, recordId) {
  const all = readAll();
  const current = Array.isArray(all[studyUid]) ? all[studyUid] : [];
  const next = current.filter((item) => item.id !== recordId);
  all[studyUid] = next;
  writeAll(all);
  return next;
}