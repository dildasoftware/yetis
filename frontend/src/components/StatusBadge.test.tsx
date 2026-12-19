import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STATUS, type StatusKind } from '../lib/status';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it.each(Object.keys(STATUS) as StatusKind[])('names %s in words, not only color', (kind) => {
    render(<StatusBadge kind={kind} />);
    expect(screen.getByText(STATUS[kind].label)).toBeInTheDocument();
  });

  it('gives every state its own shape', () => {
    const shapes = Object.values(STATUS).map((style) => style.shape);
    expect(new Set(shapes).size).toBe(shapes.length);
  });
});
