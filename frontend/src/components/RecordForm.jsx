import { useCallback, useId, useState } from 'react';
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

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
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
              className="record-form__input"
            />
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
              className="record-form__textarea"
            />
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
                className="record-form__select"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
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
                className="record-form__select"
              >
                {statuses.map((statusOption) => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <fieldset className="record-form__fieldset">
            <legend className="record-form__label">Priority</legend>
            <div className="record-form__priority-group">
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
                      className="record-form__priority-input"
                    />
                    <span>{level}</span>
                  </label>
                );
              })}
            </div>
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
