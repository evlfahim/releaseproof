import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import React from 'react';
import App from './App';

describe('web App', () => {
  it('renders without crashing (loading state)', () => {
    const html = renderToString(React.createElement(App));
    expect(html).toBeTruthy();
  });
});
