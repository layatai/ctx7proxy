export const enabledApiKeys = (accounts = []) => accounts
  .filter((account) => account.enabled !== false)
  .map(({ apiKey }) => apiKey);

export const setAccountEnabled = (accounts, id, enabled) => {
  if (typeof enabled !== 'boolean') throw new Error('Account enabled state must be a boolean');

  let found = false;
  const updated = accounts.map((account) => {
    if (account.id !== id) return account;
    found = true;
    return { ...account, enabled };
  });

  if (!found) throw new Error('Account not found');
  return updated;
};
