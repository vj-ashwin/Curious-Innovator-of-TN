import { Component } from 'react'

export function ErrorMessage() {
  return (
    <div role="alert">
      <h1>Something went wrong</h1>
      <p>This page could not be shown.</p>
      <button type="button" className="button" onClick={() => window.location.reload()}>Reload</button>
    </div>
  )
}

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <ErrorMessage /> : this.props.children
  }
}
