import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert">
        <h1>Something went wrong</h1>
        <p>This page could not be shown.</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>Reload</button>
      </div>
    )
  }
}
