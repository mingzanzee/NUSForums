import { useEffect, useState } from 'react'
import { getModules } from '../services/modules'
import type { Module } from '../types/forum'
import { CreateModuleForm } from './CreateModuleForm'
import { EmptyState } from './EmptyState'

// ModuleList loads modules, manages the create form, and renders loading, error, or list states.
export function ModuleList() {
  const [modules, setModules] = useState<Module[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const [search, setSearch] = useState('')

  // Run after rendering and whenever attempt changes; cleanup cancels an old request.
  useEffect(() => {
    const controller = new AbortController()
    // The service calls GET /api/modules and checks the response before returning it.
    getModules(controller.signal)
      .then((result) => { setModules(result); setError('') })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load modules.')
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [attempt])

  // Retry changes attempt so the loading effect runs again.
  function retry() {
    setLoading(true)
    setError('')
    setAttempt((value) => value + 1)
  }

  // Add the module returned by the API to the displayed list and close the form.
  function handleCreated(module: Module) {
    setModules((current) => [...current, module].sort((a, b) => a.code.localeCompare(b.code)))
    setShowForm(false)
  }

  return (
    <section className="discussions" aria-labelledby="modules-title">
      <div className="section-heading">
        <div>
          <p className="label"><span className="dot" /> COURSE COMMUNITIES</p>
          <h2 id="modules-title">Modules {!loading && !error && <span className="count">{modules.length}</span>}</h2>
        </div>
        <button
          className="new-post"
          type="button"
          onClick={() => setShowForm(true)}
          disabled={loading || !!error || showForm}
        >
          <span aria-hidden="true">＋</span> Create module
        </button>
      </div>
      {/* Render the creation form only while showForm is true; callbacks update this list. */}
      {showForm && <CreateModuleForm onCreated={handleCreated} onCancel={() => setShowForm(false)} />}
      <div className="feed-heading">
        <span>All modules {!loading && !error && <span className="feed-count">{modules.length}</span>}</span>
        <span><input type="search" placeholder="Search for a module..." value={search} onChange={(e) => setSearch(e.target.value)}></input></span>
      </div>
      {/* Choose one UI state: loading, error with retry, empty list, or module links. */}
      {loading ? (
        <div className="module-message" role="status">Loading modules…</div>
      ) : error ? (
        <div className="module-message" role="alert">
          <p>Couldn't load modules: {error}</p>
          <button className="text-button" type="button" onClick={retry}>Try again</button>
        </div>
      ) : modules.length === 0 ? (
        <EmptyState
          title="No modules yet."
          description="Create a module to start a course community."
          action={{ label: 'Create a module', onClick: () => setShowForm(true) }}
        />
      ) : (
        <ul className="module-list">
          {/* Filter modules based on search input and map them to list items. */}
          {/* It is a live search so no need to press enter to search */}
          {modules.filter((module) => module.id.toString().includes(search) 
                                    || module.code.toLowerCase().includes(search.toLowerCase()) 
                                    || module.name.toLowerCase().includes(search.toLowerCase()))
                  .map((module) => (
                    <li key={module.id}>
                      {/* Open /modules/{code} in a new tab; App selects ModulePage for that URL. */}
                      <a
                        className="module-link"
                        href={`/modules/${encodeURIComponent(module.code)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${module.code}: ${module.name} (opens in a new tab)`}
                      >
                        <span className="module-code">{module.code}</span>
                        <span className="module-name">{module.name}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  ))
          }
        </ul>
      )}
    </section>
  )
}
