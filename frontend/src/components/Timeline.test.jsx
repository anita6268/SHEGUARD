import { describe, it, expect, vi } from 'vitest';
/**
 * @jsxImportSource react
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

// Mock the utils dependency
vi.mock('../utils', () => ({
  getJourneyStateInfo: (status) => ({
    label: status,
    dot: status === 'EMERGENCY' || status === 'ATTENTION_NEEDED',
  }),
  formatTime: (date) => {
    if (!date) return '--';
    const d = new Date(date);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  },
  formatDateTime: (date) => {
    if (!date) return '--';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  },
}));

// Mock the icons library — avoid JSX in mock factory to prevent JSX runtime issues
vi.mock('../lib/icons', () => ({
  LucideIcons: {
    PlayCircle: () => null,
    Navigation: () => null,
    RefreshCw: () => null,
    Clock: () => null,
    CheckCircle2: () => null,
    XCircle: () => null,
    Timer: () => null,
    AlertTriangle: () => null,
    Bell: () => null,
    Hand: () => null,
    Siren: () => null,
    MapPin: () => null,
    AlertOctagon: () => null,
    ShieldCheck: () => null,
    Flag: () => null,
    Ban: () => null,
    Circle: () => null,
  },
}));

// Mock framer-motion — avoid JSX in mock factory
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children }) => children || null,
  },
}));

import Timeline from './Timeline';

describe('Timeline', () => {
  it('renders events with valid labels and timestamps', () => {
    const events = [
      {
        kind: 'event',
        type: 'journey_started',
        message: 'Journey started',
        createdAt: '2024-01-15T08:00:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    expect(screen.getByText('Journey started')).toBeInTheDocument();
  });

  it('renders each genuine SOS event separately (no dedup)', () => {
    const events = [
      {
        kind: 'event',
        type: 'sos_activated',
        message: 'SOS activated',
        createdAt: '2024-01-15T08:00:00.000Z',
      },
      {
        kind: 'event',
        type: 'sos_activated',
        message: 'SOS activated',
        createdAt: '2024-01-15T08:01:00.000Z',
      },
      {
        kind: 'event',
        type: 'emergency_resolved',
        message: 'Emergency resolved',
        createdAt: '2024-01-15T08:05:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    const sosElements = screen.getAllByText('SOS activated');
    expect(sosElements).toHaveLength(2);
  });

  it('skips events with null timestamps gracefully', () => {
    const events = [
      {
        kind: 'event',
        type: 'journey_started',
        message: 'Journey started',
        createdAt: null,
      },
      {
        kind: 'event',
        type: 'journey_completed',
        message: 'Journey completed',
        createdAt: '2024-01-15T09:00:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    expect(screen.getByText('Journey started')).toBeInTheDocument();
    expect(screen.getByText('Journey completed')).toBeInTheDocument();
  });

  it('shows fallback label when message is missing', () => {
    const events = [
      {
        kind: 'event',
        type: 'checkin_missed',
        createdAt: '2024-01-15T10:00:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    expect(screen.getByText('Check-in missed')).toBeInTheDocument();
  });

  it('renders checkin events with checkinLabelMap labels', () => {
    const events = [
      {
        kind: 'checkin',
        type: 'checkin_safe',
        message: 'Checked in - I am safe',
        status: 'safe',
        createdAt: '2024-01-15T08:00:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    expect(screen.getByText('Checked in - I am safe')).toBeInTheDocument();
  });

  it('shows "No events yet" for empty timeline', () => {
    render(<Timeline events={[]} />);
    expect(screen.getByText('No events yet.')).toBeInTheDocument();
  });

  it('handles undefined message on checkin with fallback to type', () => {
    const events = [
      {
        kind: 'checkin',
        type: 'checkin_unknown_status',
        status: 'unknown_status',
        createdAt: '2024-01-15T10:00:00.000Z',
      },
    ];
    render(<Timeline events={events} />);
    expect(screen.getByText('checkin_unknown_status')).toBeInTheDocument();
  });
});
