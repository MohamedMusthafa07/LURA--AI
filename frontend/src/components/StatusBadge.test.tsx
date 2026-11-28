import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LangProvider } from '../context/LangContext'
import { TRACKING_STATUSES } from '../types'
import StatusBadge from './StatusBadge'

describe('StatusBadge', () => {
  it('shows the English label for every status', () => {
    const labels = ['Planning to Apply', 'Preparing Documents', 'Submitted', 'Under Review', 'Approved', 'Rejected']
    TRACKING_STATUSES.forEach((s, i) => {
      const { unmount } = render(<LangProvider initial="en"><StatusBadge status={s} /></LangProvider>)
      expect(screen.getByText(labels[i])).toBeInTheDocument()
      unmount()
    })
  })
  it('shows Tamil when the language is Tamil', () => {
    render(<LangProvider initial="ta"><StatusBadge status="approved" /></LangProvider>)
    expect(screen.getByText('அங்கீகரிக்கப்பட்டது')).toBeInTheDocument()
  })
})
