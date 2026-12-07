'use client';
import { useEffect, useState } from 'react';
import {
  getObjectBrigades,
  addBrigadeToObject,
  removeBrigadeFromObject,
  previewObjectDistribution,
  Brigade,
} from '@/lib/data';
import { formatMoney } from '@/lib/utils';

type Summary = { participants: number; total: number; per_worker: number };

export function ObjectBrigadesEditor({
  objectId,
  allBrigades,
}: {
  objectId: number;
  allBrigades: Brigade[];
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<Summary | null>(null);
  const [saved, setSaved] = useState<Summary | null>(null);

  const refreshPreview = async () => {
    try {
      setPreview(await previewObjectDistribution(objectId));
    } catch {
      setPreview(null);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const rows = await getObjectBrigades(objectId);
        setSelected(new Set(rows.map(r => r.brigade_id)));
        await refreshPreview();
      } finally {
        setLoading(false);
      }
    })();
  }, [objectId]);

  const toggle = async (brigadeId: number, checked: boolean) => {
    try {
      const res = checked
        ? await addBrigadeToObject(objectId, brigadeId)
        : await removeBrigadeFromObject(objectId, brigadeId);
      setSelected(prev => {
        const next = new Set(prev);
        if (checked) next.add(brigadeId);
        else next.delete(brigadeId);
        return next;
      });
      setSaved(res);
      await refreshPreview();
    } catch (err: any) {
      alert('Ошибка: ' + (err.message || 'неизвестно'));
    }
  };

  if (loading) return <p className="text-sm text-gray-500">Загрузка состава…</p>;

  return (
    <div className="mt-4 border-t pt-3">
      <h4 className="text-sm font-semibold mb-2">Бригады на объекте</h4>
      <div className="space-y-1">
        {allBrigades.map(b => (
          <label key={b.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selected.has(b.id)}
              onChange={e => toggle(b.id, e.target.checked)}
            />
            {b.name}
          </label>
        ))}
        {allBrigades.length === 0 && (
          <p className="text-xs text-gray-400 italic">Нет бригад в справочнике</p>
        )}
      </div>

      {preview && preview.participants > 0 && (
        <p className="text-xs text-gray-600 mt-3">
          <span className="font-medium">Прогноз:</span>{' '}
          {preview.participants} чел. · каждому {formatMoney(preview.per_worker)} · всего{' '}
          {formatMoney(preview.total)}
        </p>
      )}

      {saved && saved.participants > 0 && (
        <p className="text-xs text-green-700 mt-1">
          <span className="font-medium">Пересчитано (подтверждённые):</span>{' '}
          {saved.participants} чел. · каждому {formatMoney(saved.per_worker)} · всего{' '}
          {formatMoney(saved.total)}
        </p>
      )}

      {preview && preview.participants > 0 && preview.total === 0 && (
        <p className="text-xs text-gray-400 mt-1">
          Пока нет подтверждённых работ — суммы появятся после подтверждения руководителем.
        </p>
      )}
    </div>
  );
}