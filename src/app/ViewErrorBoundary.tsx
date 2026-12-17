import { Component, type ReactNode } from 'react'

interface ViewErrorBoundaryProps {
  /** Called once when a view crashes or its chunk fails to load. */
  onError: () => void
  children: ReactNode
}

/**
 * The voyage is a bonus, never a gate: if a view throws (a failed chunk
 * download, a GPU driver quirk), hand off to the portfolio instead of a blank page.
 */
export class ViewErrorBoundary extends Component<ViewErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: unknown) {
    console.error(error)
    this.props.onError()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
