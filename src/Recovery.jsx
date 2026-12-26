import { Component } from "react";
export class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main role="alert" className="text-center">
        <h1>Something went wrong</h1>
        <p>Reload this page or return to the dashboard.</p>
        <button className="pill mx-auto" onClick={() => location.reload()}>
          Try again
        </button>
        <a href="./?track=">Return home</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
