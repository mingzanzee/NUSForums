import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createModule } from '../services/modules'
import type { Module } from '../types/forum'

type CreateModuleFormProps = {
  onCreated: (module: Module) => void
  onCancel: () => void
}

// CreateModuleForm controls module inputs and informs its parent when a module is saved.
export function CreateModuleForm({ onCreated, onCancel }: CreateModuleFormProps) {
  // State keeps input values and request status in sync with what the user sees.
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Validate the form and send the new module to the API without reloading the page.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Prevent the browser from navigating away when the form is submitted.
    event.preventDefault()
    const normalizedCode = code.trim().toUpperCase()
    const normalizedName = name.trim()
    if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(normalizedCode)) {
      setError('Use 1–20 letters, numbers or hyphens for the code, starting with a letter or number.')
      return
    }
    if (!normalizedName || Array.from(normalizedName).length > 200) {
      setError('Enter a module name of up to 200 characters.')
      return
    }
    // Disable repeated submissions while the request is in flight.
    setError('')
    setSubmitting(true)
    try {
      const module = await createModule(normalizedCode, normalizedName)
      // The parent owns the displayed list, so pass the saved result back to it.
      onCreated(module)
    } catch (err) {
      // Keep the form open and display the API or network error.
      setError(err instanceof Error ? err.message : 'Could not create the module. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>Create a module</h3>
      <p>Enter the course code and name to start a module community.</p>
      {/* value and onChange connect each input to React state; htmlFor matches the input id. */}
      <label htmlFor="module-code">Module code</label>
      <input
        id="module-code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        placeholder="e.g. CS1010"
        maxLength={20}
        required
        disabled={submitting}
      />
      <label htmlFor="module-name">Module name</label>
      <input
        id="module-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="e.g. Programming Methodology"
        required
        disabled={submitting}
      />
      {/* Only display an error after validation or an API request fails. */}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {/* Submit triggers the form’s onSubmit handler; Cancel calls the parent callback. */}
        <button className="new-post" type="submit" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create module'}
        </button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
