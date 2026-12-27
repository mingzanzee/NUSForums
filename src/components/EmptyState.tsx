type EmptyStateProps = {
  title: string
  description: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">◆</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <button className="text-button" type="button" onClick={action.onClick}>
        {action.label} <span aria-hidden="true">↗</span>
      </button>}
    </div>
  )
}
