import React from 'react';

const MODAL_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'iframe',
  'video[controls]',
  'audio[controls]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const getFocusableElements = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>(MODAL_FOCUSABLE_SELECTOR))
    .filter((element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true');

type UseModalAccessibilityOptions = {
  enabled?: boolean;
  onClose: () => void;
  onKeyDown?: (event: KeyboardEvent) => void;
};

let nextModalId = 0;
let activeModalStack: number[] = [];
let bodyScrollLockDepth = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
} | null = null;

const restoreBodyStyles = () => {
  if (!savedBodyStyles) return;
  const { position, top, left, right, width, overflow } = savedBodyStyles;
  document.body.style.position = position;
  document.body.style.top = top;
  document.body.style.left = left;
  document.body.style.right = right;
  document.body.style.width = width;
  document.body.style.overflow = overflow;
  savedBodyStyles = null;
};

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    activeModalStack = [];
    nextModalId = 0;
    if (bodyScrollLockDepth > 0) {
      restoreBodyStyles();
      window.scrollTo(0, savedScrollY);
    }
    bodyScrollLockDepth = 0;
    savedScrollY = 0;
  });
}

const lockBodyScroll = () => {
  if (bodyScrollLockDepth === 0) {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    savedBodyStyles = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
    };
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }
  bodyScrollLockDepth += 1;
};

const unlockBodyScroll = () => {
  bodyScrollLockDepth = Math.max(0, bodyScrollLockDepth - 1);
  if (bodyScrollLockDepth === 0) {
    restoreBodyStyles();
    window.scrollTo(0, savedScrollY);
    savedScrollY = 0;
  }
};

const removeActiveModal = (modalId: number) => {
  activeModalStack = activeModalStack.filter((activeModalId) => activeModalId !== modalId);
};

const isTopModal = (modalId: number) =>
  activeModalStack[activeModalStack.length - 1] === modalId;

export const useModalAccessibility = <TElement extends HTMLElement>({
  enabled = true,
  onClose,
  onKeyDown,
}: UseModalAccessibilityOptions) => {
  const modalRef = React.useRef<TElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  const onKeyDownRef = React.useRef(onKeyDown);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    onKeyDownRef.current = onKeyDown;
  }, [onKeyDown]);

  React.useEffect(() => {
    if (!enabled) return;

    const modalId = ++nextModalId;
    const previouslyFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeModalStack.push(modalId);
    lockBodyScroll();

    const focusFrameId = window.requestAnimationFrame(() => {
      const modalElement = modalRef.current;
      if (!modalElement) return;
      const [firstFocusableElement] = getFocusableElements(modalElement);
      (firstFocusableElement ?? modalElement).focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopModal(modalId)) return;

      const modalElement = modalRef.current;
      if (!modalElement) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      onKeyDownRef.current?.(event);
      if (event.defaultPrevented) return;

      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements(modalElement);
      if (focusableElements.length === 0) {
        event.preventDefault();
        modalElement.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      removeActiveModal(modalId);
      unlockBodyScroll();

      if (previouslyFocusedElement && document.contains(previouslyFocusedElement)) {
        previouslyFocusedElement.focus();
      }
    };
  }, [enabled]);

  return modalRef;
};
