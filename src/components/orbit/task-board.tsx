'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays, FolderGit2, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { canManageContent, TASK_STATUSES, type TaskStatus } from '@/lib/permissions';
import { TASK_PRIORITY_TONES, TASK_STATUS_LABELS, TASK_STATUS_TONES } from '@/lib/labels';
import { cn } from '@/lib/utils';

export interface BoardTask {
  id: string;
  owner_id: string;
  team_id: string | null;
  project_id: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
  team: { id: string; name: string } | null;
  project: { id: string; name: string; slug: string } | null;
}

export function TaskBoard({
  tasks,
  currentUser,
  memberTeamIds,
}: {
  tasks: BoardTask[];
  currentUser: { id: string; role: string };
  memberTeamIds: string[];
}) {
  const router = useRouter();
  const actor = { id: currentUser.id, role: currentUser.role };
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  function canUpdate(task: BoardTask): boolean {
    return canManageContent(actor, task.owner_id) || (Boolean(task.team_id) && memberTeamIds.includes(task.team_id as string));
  }

  async function changeStatus(task: BoardTask, status: TaskStatus) {
    if (busyId) return;
    setBusyId(task.id);
    setError(null);
    try {
      await apiRequest(`/api/tasks/${task.id}`, { method: 'PATCH', body: { status } });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteTask(task: BoardTask) {
    if (busyId) return;
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setBusyId(task.id);
    setError(null);
    try {
      await apiRequest(`/api/tasks/${task.id}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {error ? (
        <p className="mb-3 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-100" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);
          return (
            <section key={status} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3" aria-label={TASK_STATUS_LABELS[status]}>
              <header className="mb-3 flex items-center justify-between px-1">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      status === 'todo' ? 'bg-slate-400' : status === 'in_progress' ? 'bg-cyan-400' : 'bg-emerald-400',
                    )}
                    aria-hidden
                  />
                  {TASK_STATUS_LABELS[status]}
                </h2>
                <span className="text-xs text-slate-500">{columnTasks.length}</span>
              </header>

              {columnTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-slate-500">
                  No tasks here
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {columnTasks.map((task) => {
                    const overdue = Boolean(task.due_date && task.due_date < today && task.status !== 'done');
                    const editable = canUpdate(task);
                    const deletable = canManageContent(actor, task.owner_id);
                    return (
                      <li
                        key={task.id}
                        className={cn(
                          'rounded-xl border border-white/[0.07] bg-ink-850/80 p-3 transition',
                          busyId === task.id ? 'opacity-60' : 'hover:border-white/[0.15]',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              'min-w-0 flex-1 break-words text-sm font-medium leading-snug',
                              task.status === 'done' ? 'text-slate-500 line-through' : 'text-slate-100',
                            )}
                          >
                            {task.title}
                          </p>
                          {deletable ? (
                            <button
                              type="button"
                              onClick={() => void deleteTask(task)}
                              disabled={busyId === task.id}
                              className="shrink-0 rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                              aria-label={`Delete task ${task.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          ) : null}
                        </div>

                        {task.description ? (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{task.description}</p>
                        ) : null}

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone={TASK_PRIORITY_TONES[task.priority] ?? 'neutral'}>{task.priority}</Badge>
                          {task.due_date ? (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]',
                                overdue
                                  ? 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                                  : 'border-white/10 bg-white/[0.03] text-slate-400',
                              )}
                            >
                              <CalendarDays className="h-3 w-3" aria-hidden />
                              {task.due_date}
                              {overdue ? ' · overdue' : ''}
                            </span>
                          ) : null}
                        </div>

                        {(task.team || task.project) && (
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            {task.team ? (
                              <Link href={`/orbit/teams/${task.team.id}`} className="inline-flex items-center gap-1 hover:text-slate-300">
                                <Users className="h-3 w-3" aria-hidden />
                                {task.team.name}
                              </Link>
                            ) : null}
                            {task.project ? (
                              <Link href={`/buildverse/${task.project.id}`} className="inline-flex items-center gap-1 hover:text-slate-300">
                                <FolderGit2 className="h-3 w-3" aria-hidden />
                                {task.project.name}
                              </Link>
                            ) : null}
                          </div>
                        )}

                        {editable ? (
                          <div className="mt-3 flex items-center gap-2">
                            <label htmlFor={`status-${task.id}`} className="sr-only">
                              Change status
                            </label>
                            <select
                              id={`status-${task.id}`}
                              value={task.status}
                              disabled={busyId === task.id}
                              onChange={(e) => void changeStatus(task, e.target.value as TaskStatus)}
                              className="h-8 w-full rounded-lg border border-white/10 bg-ink-800 px-2 text-xs text-slate-300 outline-none transition focus:border-brand-400/60 disabled:opacity-60"
                            >
                              <option value="todo">Move to: To do</option>
                              <option value="in_progress">Move to: In progress</option>
                              <option value="done">Move to: Done</option>
                            </select>
                          </div>
                        ) : (
                          <div className="mt-3">
                            <Badge tone={TASK_STATUS_TONES[task.status] ?? 'neutral'}>
                              {TASK_STATUS_LABELS[task.status] ?? task.status}
                            </Badge>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
