"use client";

import { Component } from "react";

type Props = { name: string; children: React.ReactNode };

/**
 * Error boundary around one home section: if it throws, that section renders nothing and the
 * rest of the page stays. Errors are logged (no paid error monitoring yet: CLAUDE.md rule 1).
 */
export class SectionBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[section ${this.props.name}]`, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
