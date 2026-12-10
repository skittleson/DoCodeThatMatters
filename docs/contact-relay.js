async function postToForms(path, payload) {
  const base =
    "https://syaei69rhl.execute-api.us-east-1.amazonaws.com/prod";
  const key = `${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID()}.json`;
  const response = await fetch(`${base}/${path}?objectKey=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { success: response.status === 200 };
}