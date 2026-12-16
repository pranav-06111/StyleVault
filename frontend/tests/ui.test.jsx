import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Checkbox,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Modal,
  Select,
  ToastProvider,
  useToast,
} from '../src/components/ui/index.js';

describe('Editorial UI Components', () => {
  it('renders Button variants and handles disabled/loading states', () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button variant="primary" onClick={onClick}>
          SAVE LOOK
        </Button>
        <Button variant="secondary" loading>
          UPLOADING
        </Button>
      </div>
    );

    const saveBtn = screen.getByRole('button', { name: 'SAVE LOOK' });
    fireEvent.click(saveBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole('button', { name: 'UPLOADING' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders accessible form controls with labels and validation errors', () => {
    render(
      <div>
        <Input label="Garment Name" required error="Name is required." />
        <Select
          label="Category"
          options={[
            { value: 'tops', label: 'Tops' },
            { value: 'bottoms', label: 'Bottoms' },
          ]}
        />
        <Checkbox label="Favourite" defaultChecked />
        <IconButton icon="favorite" label="Toggle favourite" />
      </div>
    );

    const input = screen.getByLabelText(/Garment Name/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Name is required.');

    const select = screen.getByLabelText('Category');
    expect(select).toHaveValue('tops');

    const checkbox = screen.getByLabelText('Favourite');
    expect(checkbox).toBeChecked();

    expect(screen.getByRole('button', { name: 'Toggle favourite' })).toBeInTheDocument();
  });

  it('supports Modal dialog semantics and Escape key dismissal', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="OUTFIT PREVIEW">
        <p>Canvas content</p>
      </Modal>
    );

    expect(screen.getByRole('dialog', { name: 'OUTFIT PREVIEW' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders EmptyState, ErrorState, and Toast notifications', () => {
    const onRetry = vi.fn();
    function ToastTrigger() {
      const { showToast } = useToast();
      return (
        <Button onClick={() => showToast({ message: 'SAVED TO LOOKBOOK', durationMs: 0 })}>
          NOTIFY
        </Button>
      );
    }

    render(
      <ToastProvider>
        <EmptyState title="NO ITEMS" description="Upload a garment." />
        <ErrorState message="Request failed." onRetry={onRetry} />
        <ToastTrigger />
      </ToastProvider>
    );

    expect(screen.getByText('NO ITEMS')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'TRY AGAIN' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'NOTIFY' }));
    expect(screen.getByText('SAVED TO LOOKBOOK')).toBeInTheDocument();
  });
});
