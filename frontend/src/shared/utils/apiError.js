export function parseApiError(err) {
  const data = err?.response?.data;
  const status = err?.response?.status;

  const fieldErrors = {};
  if (status === 422 && Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      const field = Array.isArray(item.loc)
        ? item.loc[item.loc.length - 1]
        : item.field;
      if (field) {
        fieldErrors[field] = item.msg || item.message || 'Invalid value';
      }
    }
  } else if (status === 422 && data?.errors && typeof data.errors === 'object') {
    for (const [key, val] of Object.entries(data.errors)) {
      fieldErrors[key] = Array.isArray(val) ? val[0] : String(val);
    }
  }

  const message =
    data?.detail ||
    data?.title ||
    data?.message ||
    err?.message ||
    'Something went wrong';

  return { status, message, fieldErrors };
}