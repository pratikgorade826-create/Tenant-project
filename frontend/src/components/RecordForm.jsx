
import { useState } from 'react';

export default function RecordForm({ onCreate, disabled }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setError('');

    try {
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        category
      });

      setTitle('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Failed to create record');
    }
  };

  return (
    <form className="record-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Record title..."
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          if (error) setError('');
        }}
        disabled={disabled}
      />

      <input
        type="text"
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        disabled={disabled}
      />

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        disabled={disabled}
      >
        <option value="general">General</option>
        <option value="ops">Operations</option>
        <option value="finance">Finance</option>
      </select>

      <button type="submit" disabled={disabled}>
        Add Record
      </button>

      {error && (
        <span className="form-error">{error}</span>
      )}
    </form>
  );
}
