import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '@/components/Modal';

describe('Modal', () => {
  it('renders title and children', () => {
    render(
      <Modal title="Test Modal" onClose={vi.fn()}>
        <p>Modal body</p>
      </Modal>,
    );
    expect(screen.getByRole('heading', { name: 'Test Modal' })).toBeInTheDocument();
    expect(screen.getByText('Modal body')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(
      <Modal title="Test" onClose={onClose}>
        <p>Content</p>
      </Modal>,
    );
    fireEvent.click(screen.getByText('✕'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Escape key is pressed', () => {
    const onClose = vi.fn();
    render(
      <Modal title="Test" onClose={onClose}>
        <p>Content</p>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onEscPress instead of onClose when provided and Escape is pressed', () => {
    const onClose = vi.fn();
    const onEscPress = vi.fn();
    render(
      <Modal title="Test" onClose={onClose} onEscPress={onEscPress}>
        <p>Content</p>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onEscPress).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls onClose when overlay is mouse-downed', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal title="Test" onClose={onClose}>
        <p>Content</p>
      </Modal>,
    );
    fireEvent.mouseDown(container.querySelector('.modal-overlay')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not propagate mousedown from modal content to overlay', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal title="Test" onClose={onClose}>
        <p>Content</p>
      </Modal>,
    );
    fireEvent.mouseDown(container.querySelector('.modal-content')!);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders footer when provided', () => {
    render(
      <Modal title="Test" onClose={vi.fn()} footer={<button>Save</button>}>
        <p>Content</p>
      </Modal>,
    );
    expect(screen.getByText('Save')).toBeInTheDocument();
  });

  it('does not render footer div when footer is not provided', () => {
    const { container } = render(
      <Modal title="Test" onClose={vi.fn()}>
        <p>Content</p>
      </Modal>,
    );
    expect(container.querySelector('.modal-footer')).not.toBeInTheDocument();
  });

  it('wraps children in the body slot when bodyClassName is provided', () => {
    const { container } = render(
      <Modal title="Test" onClose={vi.fn()} bodyClassName="modal-body">
        <p>Content</p>
      </Modal>,
    );
    const body = container.querySelector('.modal-content > .modal-body');
    expect(body).toBeInTheDocument();
    expect(body).toHaveTextContent('Content');
  });

  it('renders children bare with no injected wrapper when bodyClassName is omitted', () => {
    const { container } = render(
      <Modal title="Test" onClose={vi.fn()}>
        <p>Content</p>
      </Modal>,
    );
    expect(container.querySelector('.modal-body')).not.toBeInTheDocument();
    expect(screen.getByText('Content').parentElement).toHaveClass('modal-content');
  });

  it('applies optional className to modal-content', () => {
    const { container } = render(
      <Modal title="Test" onClose={vi.fn()} className="custom-modal">
        <p>Content</p>
      </Modal>,
    );
    expect(container.querySelector('.modal-content.custom-modal')).toBeInTheDocument();
  });

  it('closes only the topmost of two stacked modals on Escape', () => {
    const lower = vi.fn();
    const upper = vi.fn();
    render(
      <>
        <Modal title="Lower" onClose={lower}>
          <p>Lower</p>
        </Modal>
        <Modal title="Upper" onClose={upper}>
          <p>Upper</p>
        </Modal>
      </>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(upper).toHaveBeenCalledTimes(1);
    expect(lower).not.toHaveBeenCalled();
  });

  it('keeps the upper modal topmost when the lower one re-renders', () => {
    const upper = vi.fn();
    const renderPair = (lower: () => void) => (
      <>
        <Modal title="Lower" onClose={lower}>
          <p>Lower</p>
        </Modal>
        <Modal title="Upper" onClose={upper}>
          <p>Upper</p>
        </Modal>
      </>
    );
    const firstLower = vi.fn();
    const secondLower = vi.fn();
    const { rerender } = render(renderPair(firstLower));
    rerender(renderPair(secondLower));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(upper).toHaveBeenCalledTimes(1);
    expect(firstLower).not.toHaveBeenCalled();
    expect(secondLower).not.toHaveBeenCalled();
  });

  it('hands Escape back to the lower modal once the upper one closes', () => {
    const lower = vi.fn();
    const { rerender } = render(
      <>
        <Modal title="Lower" onClose={lower}>
          <p>Lower</p>
        </Modal>
        <Modal title="Upper" onClose={vi.fn()}>
          <p>Upper</p>
        </Modal>
      </>,
    );
    rerender(
      <Modal title="Lower" onClose={lower}>
        <p>Lower</p>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(lower).toHaveBeenCalledTimes(1);
  });

  it('marks overlay and content with is-sheet for the sheet variant', () => {
    const { container } = render(
      <Modal title="Sheet" onClose={vi.fn()} variant="sheet">
        <p>Content</p>
      </Modal>,
    );
    expect(container.querySelector('.modal-overlay.is-sheet')).toBeInTheDocument();
    expect(container.querySelector('.modal-content.is-sheet')).toBeInTheDocument();
  });

  it('exposes the dialog by its title', () => {
    render(
      <Modal title="Named" onClose={vi.fn()}>
        <p>Content</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Named' })).toBeInTheDocument();
  });
});
