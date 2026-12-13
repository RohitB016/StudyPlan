
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  Search,
  Plus,
  FileText,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
  Clock,
  Filter,
} from 'lucide-react'

import noteService from '../services/noteService'
import subjectService from '../services/subjectService'

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    'Something went wrong. Please try again.'
  )
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function normalizeList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.content)) return data.content
  if (Array.isArray(data?.notes)) return data.notes
  if (Array.isArray(data?.subjects)) return data.subjects
  return []
}

const emptyForm = {
  title: '',
  content: '',
  subjectId: '',
}

export default function Notes() {
  const [notes, setNotes] = useState([])
  const [subjects, setSubjects] = useState([])

  const [search, setSearch] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [notesResponse, subjectsResponse] = await Promise.all([
        noteService.getAll(),
        subjectService.getAll(),
      ])

      setNotes(normalizeList(notesResponse))
      setSubjects(normalizeList(subjectsResponse))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadData])

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchesSubject =
        !selectedSubject ||
        String(note.subjectId) === selectedSubject

      return matchesSubject
    })
  }, [notes, selectedSubject])

  const openCreateEditor = () => {
    setEditingNote(null)

    setForm({
      ...emptyForm,
      subjectId:
        selectedSubject ||
        (subjects.length > 0 ? String(subjects[0].id) : ''),
    })

    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  const openEditEditor = (note) => {
    setEditingNote(note)

    setForm({
      title: note.title || '',
      content: note.content || '',
      subjectId: String(note.subjectId),
    })

    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  const closeEditor = () => {
    if (saving) return

    setEditorOpen(false)
    setEditingNote(null)
    setForm(emptyForm)
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSearch = async (value) => {
    setSearch(value)
    setError('')

    if (!value.trim()) {
      try {
        const response = await noteService.getAll()
        setNotes(normalizeList(response))
      } catch (err) {
        setError(getErrorMessage(err))
      }

      return
    }

    try {
      const response = await noteService.search(value.trim())
      setNotes(normalizeList(response))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()

    if (!form.title.trim()) {
      setError('Please enter a note title.')
      return
    }

    if (!editingNote && !form.subjectId) {
      setError('Please select a subject.')
      return
    }

    if (form.title.trim().length > 200) {
      setError('Title cannot exceed 200 characters.')
      return
    }

    if (form.content.length > 50000) {
      setError('Content cannot exceed 50000 characters.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const noteData = {
      title: form.title.trim(),
      content: form.content,
    }

    try {
      if (editingNote) {
        await noteService.update(editingNote.id, noteData)
        setSuccess('Note updated successfully.')
      } else {
        await noteService.create(
          Number(form.subjectId),
          noteData
        )
        setSuccess('Note created successfully.')
      }

      setEditorOpen(false)
      setEditingNote(null)
      setForm(emptyForm)

      const response = search.trim()
        ? await noteService.search(search.trim())
        : await noteService.getAll()

      setNotes(normalizeList(response))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (note) => {
    const confirmed = window.confirm(
      `Delete "${note.title}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await noteService.delete(note.id)

      setSuccess('Note deleted successfully.')

      const response = search.trim()
        ? await noteService.search(search.trim())
        : await noteService.getAll()

      setNotes(normalizeList(response))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleRefresh = async () => {
    setSearch('')
    setSelectedSubject('')
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <BookOpen size={20} />
            <span className="text-sm font-semibold">
              YOUR KNOWLEDGE SPACE
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            My Notes
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Organize your learning and keep important information in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          disabled={subjects.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Create Note
        </button>
      </div>

      {error && !editorOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            type="button"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{success}</span>
          <button
            onClick={() => setSuccess('')}
            type="button"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <FileText size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Notes</p>
              <p className="text-xl font-bold text-slate-900">
                {notes.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <BookOpen size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Subjects</p>
              <p className="text-xl font-bold text-slate-900">
                {subjects.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2 text-green-600">
              <Filter size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Showing Notes</p>
              <p className="text-xl font-bold text-slate-900">
                {filteredNotes.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search notes by title or content..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={selectedSubject}
          onChange={(event) => setSelectedSubject(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          <option value="">All Subjects</option>

          {subjects.map((subject) => (
            <option key={subject.id} value={String(subject.id)}>
              {subject.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          title="Refresh notes"
          className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading notes...
          </div>
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <BookOpen size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-800">
            No subjects available
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Create a subject before writing your first note.
          </p>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <FileText size={40} className="mx-auto text-slate-300" />

          <h3 className="mt-4 font-semibold text-slate-800">
            {search ? 'No matching notes found' : 'No notes yet'}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {search
              ? 'Try another search term or clear your filters.'
              : 'Create your first note to start building your knowledge library.'}
          </p>

          {!search && (
            <button
              type="button"
              onClick={openCreateEditor}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create your first note
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="flex min-h-64 flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                    <FileText size={19} />
                  </div>

                  <span className="truncate rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {note.subjectName || 'General'}
                  </span>
                </div>

                <span className="shrink-0 text-xs text-slate-400">
                  #{note.id}
                </span>
              </div>

              <h2 className="mt-5 line-clamp-2 text-lg font-semibold text-slate-900">
                {note.title}
              </h2>

              <p className="mt-3 line-clamp-5 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-500">
                {note.content || 'No content added.'}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock size={14} />
                  {formatDate(note.updatedAt || note.createdAt)}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditEditor(note)}
                    title="Edit note"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(note)}
                    title="Delete note"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingNote ? 'Edit Note' : 'Create New Note'}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingNote
                    ? 'Update your existing note.'
                    : 'Save your knowledge subject-wise.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-6">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="noteSubject"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Subject
                </label>

                <select
                  id="noteSubject"
                  name="subjectId"
                  value={form.subjectId}
                  onChange={handleFormChange}
                  disabled={Boolean(editingNote) || saving}
                  required={!editingNote}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
                >
                  <option value="">Select subject</option>

                  {subjects.map((subject) => (
                    <option key={subject.id} value={String(subject.id)}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="noteTitle"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Note Title
                  </label>

                  <span className="text-xs text-slate-400">
                    {form.title.length}/200
                  </span>
                </div>

                <input
                  id="noteTitle"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleFormChange}
                  maxLength={200}
                  placeholder="Enter your note title..."
                  required
                  disabled={saving}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="noteContent"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Note Content
                  </label>

                  <span className="text-xs text-slate-400">
                    {form.content.length}/50000
                  </span>
                </div>

                <textarea
                  id="noteContent"
                  name="content"
                  value={form.content}
                  onChange={handleFormChange}
                  maxLength={50000}
                  rows={12}
                  placeholder="Write your notes here..."
                  disabled={saving}
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeEditor}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving
                    ? 'Saving...'
                    : editingNote
                      ? 'Update Note'
                      : 'Save Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
