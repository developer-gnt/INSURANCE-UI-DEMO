import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Calendar as CalendarIcon,
  List,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { TaskItem, TaskPriority, TaskStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { formatShortDate } from '../../utils/formatters';

export const TasksCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    visibleClients,
    visibleTasks,
    getClientName,
    getStaffName,
    addTask,
    updateTask,
    deleteTask,
  } = useCRM();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [calendarMonth, setCalendarMonth] = useState({ year: 2026, month: 10 }); // Nov 2026 (0-indexed)

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '2026-11-26',
    priority: 'High' as TaskPriority,
    status: 'Pending' as TaskStatus,
    assignedStaffId: user?.staffId || 'staff-2',
    relatedClientId: visibleClients[0]?.id || '',
    category: 'Renewal' as TaskItem['category'],
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openAdd();
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filteredTasks = useMemo(() => {
    return visibleTasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [visibleTasks, statusFilter, priorityFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      dueDate: '2026-11-26',
      priority: 'Medium',
      status: 'Pending',
      assignedStaffId: user?.staffId || 'staff-2',
      relatedClientId: visibleClients[0]?.id || '',
      category: 'Renewal',
    });
    setModalOpen(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description,
      dueDate: t.dueDate,
      priority: t.priority,
      status: t.status,
      assignedStaffId: t.assignedStaffId,
      relatedClientId: t.relatedClientId || '',
      category: t.category,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      updateTask(editing.id, {
        ...form,
        relatedClientId: form.relatedClientId || undefined,
      });
    } else {
      addTask({
        ...form,
        relatedClientId: form.relatedClientId || undefined,
      });
    }
    setModalOpen(false);
  };

  // Calendar Grid calculation
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.year, calendarMonth.month, 1).getDay();
    const totalDays = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
    const cells: (number | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return cells;
  }, [calendarMonth]);

  const monthLabel = new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const d = new Date(calendarMonth.year, calendarMonth.month + delta, 1);
    setCalendarMonth({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <div>
      <PageHeader
        title="Tasks & Calendar"
        subtitle="Schedule and track renewal follow-ups, claim deadlines, KYC reminders, and client callbacks."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Tasks & Calendar' }]}
        actions={
          <>
            <div className="inline-flex items-center p-1 rounded-xl bg-white border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                  viewMode === 'list' ? 'bg-[#0D8A7E] text-white' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                  viewMode === 'calendar' ? 'bg-[#0D8A7E] text-white' : 'text-slate-600'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                Calendar
              </button>
            </div>
            <button
              type="button"
              onClick={openAdd}
              className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Task
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Pending', 'In Progress', 'Overdue', 'Completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st ? 'bg-[#0D8A7E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 px-3 text-xs font-medium rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">No tasks match the selected filters.</div>
          ) : (
            filteredTasks.map((t) => {
              const isDone = t.status === 'Completed';
              return (
                <div
                  key={t.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFA] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(t.id, { status: isDone ? 'Pending' : 'Completed' })
                      }
                      className="mt-0.5 text-[#0D8A7E] hover:scale-105 transition-transform shrink-0"
                      aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                    >
                      {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5 text-slate-400" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-bold ${isDone ? 'line-through text-slate-400' : 'text-[#0F223A]'}`}>
                          {t.title}
                        </p>
                        <StatusBadge status={t.priority} />
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                      <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
                        Due {formatShortDate(t.dueDate)} · {t.category}
                        {t.relatedClientId ? ` · Client: ${getClientName(t.relatedClientId)}` : ''}
                        {isAdmin ? ` · Owner: ${getStaffName(t.assignedStaffId)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
                      title="Edit Task"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Interactive Monthly Calendar View */
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F223A]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="min-h-[86px] rounded-xl bg-slate-50/60" />;
              }
              const dateKey = `${calendarMonth.year}-${String(calendarMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayTasks = filteredTasks.filter((t) => t.dueDate === dateKey);
              const isToday = dateKey === '2026-11-23';

              return (
                <div
                  key={dateKey}
                  className={`min-h-[86px] p-2 rounded-xl border text-left ${
                    isToday ? 'border-[#0D8A7E] bg-[#EDF9F4]/50' : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      isToday ? 'text-[#0D8A7E]' : 'text-slate-700'
                    }`}
                  >
                    {day}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayTasks.map((dt) => (
                      <button
                        key={dt.id}
                        type="button"
                        onClick={() => openEdit(dt)}
                        className={`w-full text-left text-[10px] font-medium px-1.5 py-1 rounded-md truncate ${
                          dt.status === 'Overdue'
                            ? 'bg-red-50 text-red-700'
                            : dt.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 line-through'
                            : 'bg-teal-50 text-[#06363D]'
                        }`}
                        title={dt.title}
                      >
                        {dt.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : 'Create Follow-Up Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Call client regarding HDFC ERGO renewal"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as TaskItem['category'] })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Renewal">Renewal</option>
                <option value="Claim">Claim</option>
                <option value="KYC">KYC</option>
                <option value="Client Follow-up">Client Follow-up</option>
                <option value="Insurer Portal">Insurer Portal</option>
                <option value="Payment">Payment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Related Client</label>
              <select
                value={form.relatedClientId}
                onChange={(e) => setForm({ ...form, relatedClientId: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="">None</option>
                {visibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assign To Staff</label>
                <select
                  value={form.assignedStaffId}
                  onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
                >
                  {db.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              {editing ? 'Save Task' : 'Schedule Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteTask(deleteTarget.id)}
        title="Delete Task?"
        description={`Remove task "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
