import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useBranding } from '../context/BrandingContext';
import './AddItemModal.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const DEFAULT_CATEGORIES = ['Workspace', 'Project', 'Task', 'Documentation'];
const DEFAULT_PRIORITIES = ['Low', 'Medium', 'High'];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function getFocusableElements(container) {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.offsetParent !== null
  );
}

function CloseIcon() {
  return (
    <svg
      className="add-item-modal__close-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function AddItemModalDialog({
  onClose,
  onSubmit,
  resolvedPrimaryColor,
  title,
  subtitle,
  submitLabel,
  cancelLabel,
  categories,
  priorities,
}) {
  const titleId = useId();
  const subtitleId = useId();
  const formId = useId();

  const dialogRef = useRef(null);
  const nameInputRef = useRef(null);
  const backdropMouseDownRef = useRef(false);

  const initialCategory = categories[0] ?? 'Workspace';
  const initialPriority = priorities.includes('Medium')
    ? 'Medium'
    : priorities[0] ?? 'Medium';

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: initialCategory,
    priority: initialPriority,
  });
  const [nameError, setNameError] = useState('');

  const handleClose = useCallback(() => {
    if (typeof onClose === 'function') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    const previousActiveElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    nameInputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return;
      }

      const focusable = getFocusableElements(dialogRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === first ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !dialogRef.current.contains(document.activeElement)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (
        previousActiveElement &&
        typeof previousActiveElement.focus === 'function'
      ) {
        previousActiveElement.focus();
      }
    };
  }, [handleClose]);

  const handleBackdropMouseDown = (event) => {
    backdropMouseDownRef.current = event.target === event.currentTarget;
  };

  const handleBackdropClick = (event) => {
    if (backdropMouseDownRef.current && event.target === event.currentTarget) {
      handleClose();
    }
    backdropMouseDownRef.current = false;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === 'name' && nameError) {
      setNameError('');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setNameError('Item name is required.');
      nameInputRef.current?.focus();
      return;
    }

    const payload = {
      name: trimmedName,
      description: formData.description.trim(),
      category: formData.category,
      priority: formData.priority,
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
    handleClose();
  };

  const modalStyle = {
    '--primary-color': resolvedPrimaryColor,
  };

  return (
    <div
      className="add-item-modal__backdrop"
      style={modalStyle}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        className="add-item-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
      >
        <header className="add-item-modal__header">
          <div className="add-item-modal__heading">
            <h2 id={titleId} className="add-item-modal__title">
              {title}
            </h2>
            {subtitle && (
              <p id={subtitleId} className="add-item-modal__subtitle">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="add-item-modal__close"
            onClick={handleClose}
            aria-label="Close modal"
            title="Close"
          >
            <CloseIcon />
          </button>
        </header>

        <form className="add-item-modal__form" onSubmit={handleSubmit} noValidate>
          <div className="add-item-modal__body">
            <div className="add-item-modal__field">
              <label
                htmlFor={`${formId}-name`}
                className="add-item-modal__label"
              >
                Item Name
              </label>
              <input
                ref={nameInputRef}
                id={`${formId}-name`}
                name="name"
                type="text"
                placeholder="e.g., Q4 Customer Onboarding"
                value={formData.name}
                onChange={handleChange}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? `${formId}-name-error` : undefined}
                className={`add-item-modal__input ${
                  nameError ? 'add-item-modal__input--error' : ''
                }`.trim()}
              />
              {nameError && (
                <p
                  id={`${formId}-name-error`}
                  className="add-item-modal__error"
                  role="alert"
                >
                  {nameError}
                </p>
              )}
            </div>

            <div className="add-item-modal__field">
              <label
                htmlFor={`${formId}-description`}
                className="add-item-modal__label"
              >
                Description
              </label>
              <textarea
                id={`${formId}-description`}
                name="description"
                rows={3}
                placeholder="Briefly describe the scope or goal..."
                value={formData.description}
                onChange={handleChange}
                className="add-item-modal__textarea"
              />
            </div>

            <div className="add-item-modal__field">
              <label
                htmlFor={`${formId}-category`}
                className="add-item-modal__label"
              >
                Category
              </label>
              <select
                id={`${formId}-category`}
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="add-item-modal__select"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="add-item-modal__fieldset">
              <legend className="add-item-modal__label">Priority</legend>
              <div className="add-item-modal__priority-group">
                {priorities.map((level) => {
                  const optionId = `${formId}-priority-${level.toLowerCase()}`;
                  const isChecked = formData.priority === level;

                  return (
                    <label
                      key={level}
                      htmlFor={optionId}
                      className={`add-item-modal__priority-option ${
                        isChecked
                          ? 'add-item-modal__priority-option--selected'
                          : ''
                      }`.trim()}
                    >
                      <input
                        id={optionId}
                        type="radio"
                        name="priority"
                        value={level}
                        checked={isChecked}
                        onChange={handleChange}
                        className="add-item-modal__priority-input"
                      />
                      <span>{level}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <footer className="add-item-modal__footer">
            <button
              type="button"
              className="add-item-modal__button add-item-modal__button--cancel"
              onClick={handleClose}
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              className="add-item-modal__button add-item-modal__button--create"
            >
              {submitLabel}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

/**
 * Reusable accessible modal dialog for creating a new workspace item, project, or task.
 */
export function AddItemModal({
  isOpen = false,
  onClose,
  onSubmit,
  primaryColor,
  title = 'Create New Item',
  subtitle = 'Add a new item, project, or task to this workspace.',
  submitLabel = 'Create',
  cancelLabel = 'Cancel',
  categories = DEFAULT_CATEGORIES,
  priorities = DEFAULT_PRIORITIES,
}) {
  const branding = useBranding();

  if (!isOpen) {
    return null;
  }

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  return (
    <AddItemModalDialog
      onClose={onClose}
      onSubmit={onSubmit}
      resolvedPrimaryColor={resolvedPrimaryColor}
      title={title}
      subtitle={subtitle}
      submitLabel={submitLabel}
      cancelLabel={cancelLabel}
      categories={
        Array.isArray(categories) && categories.length > 0
          ? categories
          : DEFAULT_CATEGORIES
      }
      priorities={
        Array.isArray(priorities) && priorities.length > 0
          ? priorities
          : DEFAULT_PRIORITIES
      }
    />
  );
}

export default AddItemModal;

