import { useCallback, useId, useMemo, useState } from 'react';
import { useBranding } from '../context/BrandingContext';
import './RecordForm.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const DEFAULT_CATEGORIES = ['Workspace', 'Project', 'Task', 'Documentation'];
const DEFAULT_STATUSES = ['Active', 'Pending', 'Archived'];
const DEFAULT_PRIORITIES = ['Low', 'Medium', 'High'];
const MIN_TITLE_LENGTH = 3;
const MIN_DESCRIPTION_LENGTH = 10;

function validateField(name, value) {
  const trimmedValue = String(value ?? '').trim();

  switch (name) {
    case 'title':
      if (!trimmedValue) {
        return 'Record Title is required.';
      }
      if (trimmedValue.length < MIN_TITLE_LENGTH) {
        return `Record Title must be at least ${MIN_TITLE_LENGTH} characters.`;
      }
      return '';
    case 'description':
      if (!trimmedValue) {
        return 'Description is required.';
      }
      if (trimmedValue.length < MIN_DESCRIPTION_LENGTH) {
        return `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.`;
      }
      return '';
    case 'category':
      if (!trimmedValue) {
        return 'Category is required.';
      }
      return '';
    case 'status':
      if (!trimmedValue) {
        return 'Status is required.';
      }
      return '';
    case 'priority':
      if (!trimmedValue) {
        return 'Priority is required.';
      }
      return '';
    default:
      return '';
  }
}

function validateForm(values) {
  const validationErrors = {};

  ['title', 'description', 'category', 'status', 'priority'].forEach(
    (fieldName) => {
      const errorMessage = validateField(fieldName, values[fieldName]);
      if (errorMessage) {
        validationErrors[fieldName] = errorMessage;
      }
    }
  );

  return validationErrors;
}

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function buildFormState(initialData, categories, statuses, priorities) {
  const data = initialData && typeof initialData === 'object' ? initialData : {};
  const defaultCategory = categories[0] ?? 'Workspace';
  const defaultStatus = statuses[0] ?? 'Active';
  const defaultPriority = priorities.includes('Medium')
    ? 'Medium'
    : priorities[0] ?? 'Medium';

  return {
    title: typeof data.title === 'string' ? data.title : '',
    description: typeof data.description === 'string' ? data.description : '',
    category:
      typeof data.category === 'string' && data.category.trim()
        ? data.category
        : defaultCategory,
    status:
      typeof data.status === 'string' && data.status.trim()
        ? data.status
        : defaultStatus,
    priority:
      typeof data.priority === 'string' && data.priority.trim()
        ? data.priority
        : defaultPriority,
  };
}

function RecordFormContent({
  initialData,
  onSubmit,
  onCancel,
  isEditing,
  resolvedPrimaryColor,
  heading,
  subheading,
  categories,
  statuses,
  priorities,
  className,
}) {
  const formId = useId();
  const titleId = useId();

  const [formData, setFormData] = useState(() =>
    buildFormState(initialData, categories, statuses, priorities)
  );
  const [errors, setErrors] = useState({});

  const isFormValid = useMemo(
    () => Object.keys(validateForm(formData)).length === 0,
    [formData]
  );

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors((prev) => {
      if (!prev[name]) {
        return prev;
      }
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const handleBlur = useCallback((event) => {
    const { name, value } = event.target;
    const errorMessage = validateField(name, value);
    setErrors((prev) => {
      if (!errorMessage) {
        if (!prev[name]) {
          return prev;
        }
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return {
        ...prev,
        [name]: errorMessage,
      };
    });
  }, []);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      const validationErrors = validateForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }
      setErrors({});
      if (typeof onSubmit === 'function') {
        onSubmit(formData);
      }
    },
    [formData, onSubmit]
  );

  const handleCancel = useCallback(() => {
    if (typeof onCancel === 'function') {
      onCancel();
    }
  }, [onCancel]);

  const resolvedHeading =
    heading || (isEditing ? 'Edit Record' : 'Create New Record');
  const resolvedSubheading =
    subheading ||
    (isEditing
      ? 'Update the details below and save your changes.'
      : 'Fill in the details below to create a new record.');

  return (
    <section
      className={`record-form-card ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-labelledby={titleId}
    >
      <header className="record-form-card__header">
        <div className="record-form-card__heading">
          <h2 id={titleId} className="record-form-card__title">
            {resolvedHeading}
          </h2>
          <p className="record-form-card__subtitle">{resolvedSubheading}</p>
        </div>
        {isEditing && (
          <span className="record-form-card__mode-badge">Editing</span>
        )}
      </header>

      <form className="record-form" onSubmit={handleSubmit} noValidate>
        <div className="record-form__body">
          <div className="record-form__field">
            <label htmlFor={`${formId}-title`} className="record-form__label">
              Record Title
            </label>
            <input
              id={`${formId}-title`}
              name="title"
              type="text"
              placeholder="e.g., Enterprise Tenant Onboarding"
              value={formData.title}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${formId}-title-error` : undefined}
              className={`record-form__input ${
                errors.title ? 'record-form__control--error' : ''
              }`.trim()}
            />
            {errors.title ? (
              <p
                id={`${formId}-title-error`}
                className="record-form__error"
                role="alert"
              >
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className="record-form__field">
            <label
              htmlFor={`${formId}-description`}
              className="record-form__label"
            >
              Description
            </label>
            <textarea
              id={`${formId}-description`}
              name="description"
              rows={4}
              placeholder="Describe the record scope, goals, or notes..."
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? `${formId}-description-error` : undefined
              }
              className={`record-form__textarea ${
                errors.description ? 'record-form__control--error' : ''
              }`.trim()}
            />
            {errors.description ? (
              <p
                id={`${formId}-description-error`}
                className="record-form__error"
                role="alert"
              >
                {errors.description}
              </p>
            ) : null}
          </div>

          <div className="record-form__row">
            <div className="record-form__field">
              <label
                htmlFor={`${formId}-category`}
                className="record-form__label"
              >
                Category
              </label>
              <select
                id={`${formId}-category`}
                name="category"
                value={formData.category}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={
                  errors.category ? `${formId}-category-error` : undefined
                }
                className={`record-form__select ${
                  errors.category ? 'record-form__control--error' : ''
                }`.trim()}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category ? (
                <p
                  id={`${formId}-category-error`}
                  className="record-form__error"
                  role="alert"
                >
                  {errors.category}
                </p>
              ) : null}
            </div>

            <div className="record-form__field">
              <label
                htmlFor={`${formId}-status`}
                className="record-form__label"
              >
                Status
              </label>
              <select
                id={`${formId}-status`}
                name="status"
                value={formData.status}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.status)}
                aria-describedby={
                  errors.status ? `${formId}-status-error` : undefined
                }
                className={`record-form__select ${
                  errors.status ? 'record-form__control--error' : ''
                }`.trim()}
              >
                {statuses.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
              {errors.status ? (
                <p
                  id={`${formId}-status-error`}
                  className="record-form__error"
                  role="alert"
                >
                  {errors.status}
                </p>
              ) : null}
            </div>
          </div>

          <fieldset
            className="record-form__fieldset"
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={
              errors.priority ? `${formId}-priority-error` : undefined
            }
          >
            <legend className="record-form__label">Priority</legend>
            <div
              className={`record-form__priority-group ${
                errors.priority ? 'record-form__priority-group--error' : ''
              }`.trim()}
            >
              {priorities.map((level) => {
                const optionId = `${formId}-priority-${level.toLowerCase()}`;
                const isChecked = formData.priority === level;

                return (
                  <label
                    key={level}
                    htmlFor={optionId}
                    className={`record-form__priority-option ${
                      isChecked ? 'record-form__priority-option--selected' : ''
                    }`.trim()}
                  >
                    <input
                      id={optionId}
                      type="radio"
                      name="priority"
                      value={level}
                      checked={isChecked}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className="record-form__priority-input"
                    />
                    <span>{level}</span>
                  </label>
                );
              })}
            </div>
            {errors.priority ? (
              <p
                id={`${formId}-priority-error`}
                className="record-form__error"
                role="alert"
              >
                {errors.priority}
              </p>
            ) : null}
          </fieldset>
        </div>

        <footer className="record-form__footer">
          <button
            type="button"
            className="record-form__button record-form__button--cancel"
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isFormValid}
            className="record-form__button record-form__button--save"
          >
            Save
          </button>
        </footer>
      </form>
    </section>
  );
}

/**
 * Reusable controlled form for creating and editing multi-tenant records.
 */
export function RecordForm({
  initialData = null,
  onSubmit,
  onCancel,
  isEditing = false,
  primaryColor,
  heading = '',
  subheading = '',
  categories = DEFAULT_CATEGORIES,
  statuses = DEFAULT_STATUSES,
  priorities = DEFAULT_PRIORITIES,
  className = '',
}) {
  const branding = useBranding();

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const resolvedCategories =
    Array.isArray(categories) && categories.length > 0
      ? categories
      : DEFAULT_CATEGORIES;
  const resolvedStatuses =
    Array.isArray(statuses) && statuses.length > 0
      ? statuses
      : DEFAULT_STATUSES;
  const resolvedPriorities =
    Array.isArray(priorities) && priorities.length > 0
      ? priorities
      : DEFAULT_PRIORITIES;

  const recordKey = `${isEditing ? 'edit' : 'create'}-${
    initialData?.id ?? initialData?.title ?? 'new'
  }`;

  return (
    <RecordFormContent
      key={recordKey}
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isEditing={isEditing}
      resolvedPrimaryColor={resolvedPrimaryColor}
      heading={heading}
      subheading={subheading}
      categories={resolvedCategories}
      statuses={resolvedStatuses}
      priorities={resolvedPriorities}
      className={className}
    />
  );
}

export default RecordForm;
