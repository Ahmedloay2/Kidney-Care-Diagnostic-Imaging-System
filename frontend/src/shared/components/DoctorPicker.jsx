import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { FormSelect } from './FormField';

export default function DoctorPicker({
  value,
  onChange,
  label = 'Select Doctor',
  error,
}) {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/doctors')
      .then((res) => {
        if (active) setDoctors(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setDoctors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <FormSelect
      label={label}
      error={error}
      value={value || ''}
      disabled={loading}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">
        {loading ? 'Loading doctors...' : '-- Choose a Nephrologist --'}
      </option>
      {doctors.map((doc) => (
        <option key={doc.user_id} value={doc.user_id}>
          {doc.full_name}
        </option>
      ))}
    </FormSelect>
  );
}