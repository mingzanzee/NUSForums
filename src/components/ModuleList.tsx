import { useEffect, useState } from 'react'
import { getModules } from '../services/modules'
import type { Module } from '../types/forum'
import { CreateModuleForm } from './CreateModuleForm'
import { EmptyState } from './EmptyState'

export function ModuleList() {
  const [modules, setModules] = useState<Module[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getModules(controller.signal)
      .then((result) => { setModules(result); setError('') })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load modules.')
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setLoading(true)
    setError('')
    setAttempt((value) => value + 1)
  }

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
        <button className="new-post" type="button" onClick={() => setShowForm(true)} disabled={loading || !!error || showForm}>
          <span aria-hidden="true">＋</span> Create module
        </button>
      </div>
      {showForm && <CreateModuleForm onCreated={handleCreated} onCancel={() => setShowForm(false)} />}
      <div className="feed-heading"><span>All modules {!loading && !error && <span className="feed-count">{modules.length}</span>}</span></div>
      {
        loading ? <div className="module-message" role="status">Loading modules…</div>
          : error ? <div className="module-message" role="alert"><p>Couldn't load modules: {error}</p><button className="text-button" type="button" onClick={retry}>Try again</button></div>
          : modules.length === 0 ? <EmptyState title="No modules yet." description="Create a module to start a course community." action={{ label: 'Create a module', onClick: () => setShowForm(true) }} />
          : <ul className="module-list">
              {modules.map((module) => 
                <li key={module.id}>
                  <a className="module-link" href={`/modules/${encodeURIComponent(module.code)}`} target="_blank" rel="noopener noreferrer" aria-label={`${module.code}: ${module.name} (opens in a new tab)`}><span className="module-code">{module.code}</span><span className="module-name">{module.name}</span><span aria-hidden="true">↗</span></a>
                </li>)
              }
            </ul>
      }
    </section>
  )
}
