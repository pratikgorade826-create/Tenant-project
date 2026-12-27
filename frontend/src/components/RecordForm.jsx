
import { useState } from 'react';

export default function RecordForm({ onCreate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');

  const handleSubmit = async (e) => {
    e.preventDefault();

    await onCreate({
      title: title.trim(),
      description: description.trim(),
      category
    });

    setTitle('');
    setDescription('');
  };

  return (
    <form className="record-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Record title..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <input
        type="text"
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="general">General</option>
        <option value="ops">Operations</option>
        <option value="finance">Finance</option>
      </select>

      <button type="submit">Add Record</button>
    </form>
  );
}
