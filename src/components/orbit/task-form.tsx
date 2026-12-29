'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { TASK_PRIORITIES, TASK_STATUSES } from '@/lib/permissions';
import { TASK_STATUS_LABELS, labelize } from '@/lib/labels';

export interface SimpleOption {
  id: string;
  name: string;
}

export function TaskForm({
  teams,
  projects,
  defaultTeamId = '',
  defaultProjectId = '',
  title = 'New task',
}: {
  teams: SimpleOption[];
  projects: SimpleOption[];
  defaultTeamId?: string;
  defaultProjectId?: string;
  title?: string;
}) {
  const router = useRouter();
  const [taskTitle, setTaskTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [teamId, setTeamId] = useState(defaultTeamId);
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasTeams = teams.some((team) => team.id === teamId);
  const hasProjects = projects.some((project) => project.id === projectId);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/api/tasks', {
        body: {
          title: taskTitle,
          description,
          status,
          priority,
          dueDate,
          teamId: teamId || null,
          projectId: projectId || null,
        },
      });
      setTaskTitle('');
      setDescription('');
      setDueDate('');
      setStatus('todo');
      setPriority('medium');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-3.5 p-4 sm:p-5" noValidate>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Field label="Title" htmlFor="task-title">
        <Input
          id="task-title"
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          maxLength={160}
          required
          placeholder="Design the onboarding screen"
        />
      </Field>

      <Field label="Description" htmlFor="task-description">
        <Textarea
          id="task-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={2}
          className="min-h-[70px]"
          placeholder="Optional details, links or acceptance notes."
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Status" htmlFor="task-status">
          <Select id="task-status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 py-0 text-xs">
            {TASK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {TASK_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="task-priority">
          <Select id="task-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="h-10 py-0 text-xs">
            {TASK_PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {labelize(value)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Due date" htmlFor="task-due">
        <Input
          id="task-due"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="h-10 py-0 text-xs"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Team" htmlFor="task-team">
          <Select id="task-team" value={teamId} onChange={(e) => setTeamId(e.target.value)} className="h-10 py-0 text-xs">
            <option value="">No team</option>
            {!hasTeams && teamId ? <option value={teamId}>Current team</option> : null}
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Project" htmlFor="task-project">
          <Select id="task-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="h-10 py-0 text-xs">
            <option value="">No project</option>
            {!hasProjects && projectId ? <option value={projectId}>Current project</option> : null}
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Button type="submit" className="w-full" loading={loading} disabled={!taskTitle.trim()}>
        {!loading ? <Plus className="h-4 w-4" aria-hidden /> : null}
        Add task
      </Button>
    </form>
  );
}
