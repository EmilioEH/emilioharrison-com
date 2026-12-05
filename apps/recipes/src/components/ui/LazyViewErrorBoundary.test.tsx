import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { LazyViewErrorBoundary } from './LazyViewErrorBoundary'

const Throws: React.FC<{ message: string }> = ({ message }) => {
  throw new TypeError(message)
}

describe('LazyViewErrorBoundary', () => {
  it('offers a reload, not a retry, when a screen failed to load after a deploy', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.fn()
    Object.defineProperty(window, 'location', {
      value: { ...window.location, reload },
      configurable: true,
    })

    render(
      <LazyViewErrorBoundary>
        <Throws message="Failed to fetch dynamically imported module: /_astro/Week.abc.js" />
      </LazyViewErrorBoundary>,
    )

    expect(screen.getByText(/new version of the app/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(reload).toHaveBeenCalled()
  })
})
