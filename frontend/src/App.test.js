import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the multimodal assistant heading', async () => {
  render(<App />);
  expect(screen.getByText(/Multimodal AI Assistant/i)).toBeInTheDocument();
  expect(await screen.findByText(/Assistant workspace/i)).toBeInTheDocument();
});
