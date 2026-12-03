import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { apiFetch } from '@/lib/platformApi';

interface Milestone {
  id: string;
  title: string;
  description: string;
  deliverable: string;
  due_date: string | null;
  status: string;
}
interface Task {
  id: string;
  title: string;
  description: string;
  milestone_id: string | null;
  status: string;
  client_visible: boolean;
}
interface WorkPlan {
  milestones: Milestone[];
  tasks: Task[];
  feedback: Array<{ id: string; comment: string; created_at: string }>;
}

const milestoneStatuses = { pending: 'Pending', in_progress: 'In progress', in_review: 'In review', completed: 'Completed' };
const taskStatuses = { todo: 'To do', in_progress: 'In progress', blocked: 'Blocked', done: 'Done' };
const fieldClass = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-slate-600 bg-obsidian px-3 py-2 text-sm text-ink';

export function ProjectWorkPlan({ projectId, onSaved }: { projectId: string; onSaved: () => void }) {
  const [plan, setPlan] = useState<WorkPlan>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetch<WorkPlan>(`/api/projects/${projectId}`).then((response) => {
      if (!active) return;
      setError(response.ok ? '' : response.message || 'Unable to load the work plan.');
      if (response.ok && response.data) setPlan(response.data);
    });
    return () => { active = false; };
  }, [projectId, revision]);

  async function save(event: FormEvent<HTMLFormElement>, kind: 'milestone' | 'task', id?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setResult('');
    const response = await apiFetch(`/api/admin/projects/${projectId}`, {
      method: 'PATCH',
      body: {
        action: `upsert_${kind}`, title: values.get('title'), description: values.get('description'), status: values.get('status'),
        ...(kind === 'milestone'
          ? { milestoneId: id, deliverable: values.get('deliverable'), dueDate: values.get('dueDate') }
          : { taskId: id, milestoneId: values.get('milestoneId') || null, clientVisible: values.has('clientVisible') }),
      },
    });
    setSaving(false);
    setResult(response.ok ? 'Changes saved.' : response.message || 'Unable to save changes.');
    if (response.ok) {
      if (!id) form.reset();
      setRevision((value) => value + 1);
      onSaved();
    }
  }

  function milestoneForm(milestone?: Milestone) {
    return (
      <form onSubmit={(event) => void save(event, 'milestone', milestone?.id)} className="grid gap-3 py-3 sm:grid-cols-2">
        <label className="text-sm">Title<input required name="title" maxLength={180} defaultValue={milestone?.title} className={fieldClass} /></label>
        <label className="text-sm">Status<select name="status" defaultValue={milestone?.status ?? 'pending'} className={fieldClass}>
          {Object.entries(milestoneStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="text-sm">Deliverable<input name="deliverable" maxLength={240} defaultValue={milestone?.deliverable} className={fieldClass} /></label>
        <label className="text-sm">Due date<input type="date" name="dueDate" defaultValue={milestone?.due_date ?? ''} className={fieldClass} /></label>
        <label className="text-sm sm:col-span-2">Description<textarea name="description" rows={2} maxLength={1000} defaultValue={milestone?.description} className={fieldClass} /></label>
        <Button size="sm" type="submit" disabled={saving}>{milestone ? 'Save milestone' : 'Create milestone'}</Button>
      </form>
    );
  }

  function taskForm(task?: Task) {
    return (
      <form onSubmit={(event) => void save(event, 'task', task?.id)} className="grid gap-3 py-3 sm:grid-cols-2">
        <label className="text-sm">Title<input required name="title" maxLength={180} defaultValue={task?.title} className={fieldClass} /></label>
        <label className="text-sm">Status<select name="status" defaultValue={task?.status ?? 'todo'} className={fieldClass}>
          {Object.entries(taskStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="text-sm">Milestone<select name="milestoneId" defaultValue={task?.milestone_id ?? ''} className={fieldClass}>
          <option value="">No milestone</option>
          {plan?.milestones.map((milestone) => <option value={milestone.id} key={milestone.id}>{milestone.title}</option>)}
        </select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="clientVisible" defaultChecked={task?.client_visible ?? false} /> Visible to client</label>
        <label className="text-sm sm:col-span-2">Description<textarea name="description" rows={2} maxLength={1000} defaultValue={task?.description} className={fieldClass} /></label>
        <Button size="sm" type="submit" disabled={saving}>{task ? 'Save task' : 'Create task'}</Button>
      </form>
    );
  }

  return (
    <section className="space-y-4 border-y border-[#263449] py-5" aria-label="Project work plan">
      <h3 className="font-display text-lg font-semibold">Work plan</h3>
      {error ? <p role="alert" className="text-sm text-rose-300">{error}</p> : !plan ? <p role="status">Loading work plan…</p> : (
        <>
          <p role="status" className="text-sm text-slate-muted">{result}</p>
          <details><summary className="min-h-11 cursor-pointer py-2 font-medium">New milestone</summary>{milestoneForm()}</details>
          {plan.milestones.map((milestone) => (
            <details key={milestone.id} className="border-t border-[#263449]">
              <summary className="min-h-11 cursor-pointer break-words py-2">{milestone.title} <StatusBadge status={milestone.status} /></summary>
              {milestoneForm(milestone)}
            </details>
          ))}
          <details><summary className="min-h-11 cursor-pointer py-2 font-medium">New task</summary>{taskForm()}</details>
          {plan.tasks.map((task) => (
            <details key={task.id} className="border-t border-[#263449]">
              <summary className="min-h-11 cursor-pointer break-words py-2">{task.title} <StatusBadge status={task.status} /></summary>
              {taskForm(task)}
            </details>
          ))}
          <div className="border-t border-[#263449] pt-3">
            <h4 className="font-semibold">Client feedback</h4>
            {plan.feedback.length === 0 ? <p className="mt-2 text-sm text-slate-muted">No feedback yet.</p> : (
              <ul className="divide-y divide-[#263449]">
                {plan.feedback.map((entry) => <li key={entry.id} className="break-words py-3">
                  <time dateTime={entry.created_at} className="text-xs text-slate-muted">{new Date(entry.created_at).toLocaleDateString()}</time>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{entry.comment}</p>
                </li>)}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
