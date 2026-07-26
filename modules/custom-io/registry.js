const ID_PATTERN = /^[a-z][a-z0-9-]*$/;
const EXTENSION_PATTERN = /^\.[a-z0-9][a-z0-9._-]*$/i;

function requireText(value, message) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(message);
  }
  return value.trim();
}

function freezeOperation(providerId, operation, seenIds) {
  if (!operation || typeof operation !== "object") {
    throw new TypeError(`Invalid Custom I/O operation for ${providerId}`);
  }
  const id = requireText(
    operation.id,
    `Invalid Custom I/O operation ID for ${providerId}`
  );
  if (!ID_PATTERN.test(id)) {
    throw new TypeError(`Invalid Custom I/O operation ID: ${providerId}/${id}`);
  }
  if (seenIds.has(id)) {
    throw new TypeError(`Duplicate Custom I/O operation ID: ${providerId}/${id}`);
  }
  seenIds.add(id);
  const label = requireText(
    operation.label,
    `Invalid Custom I/O operation label: ${providerId}/${id}`
  );
  if (!Array.isArray(operation.extensions) || operation.extensions.length === 0) {
    throw new TypeError(
      `Custom I/O operation requires extensions: ${providerId}/${id}`
    );
  }
  const extensions = operation.extensions.map((extension) => {
    if (typeof extension !== "string" || !EXTENSION_PATTERN.test(extension)) {
      throw new TypeError(`Invalid Custom I/O extension: ${extension}`);
    }
    return extension.toLowerCase();
  });
  if (typeof operation.enabled !== "boolean") {
    throw new TypeError(
      `Custom I/O operation requires enabled state: ${providerId}/${id}`
    );
  }
  const disabledReason = operation.enabled
    ? undefined
    : requireText(
        operation.disabledReason,
        `Disabled Custom I/O operation requires a reason: ${providerId}/${id}`
      );
  return Object.freeze({
    id,
    label,
    extensions: Object.freeze(extensions),
    enabled: operation.enabled,
    ...(disabledReason ? { disabledReason } : {})
  });
}

function freezeProvider(provider, seenIds) {
  if (!provider || typeof provider !== "object") {
    throw new TypeError("Invalid Custom I/O provider");
  }
  const id = requireText(provider.id, "Invalid Custom I/O provider ID");
  if (!ID_PATTERN.test(id)) {
    throw new TypeError(`Invalid Custom I/O provider ID: ${id}`);
  }
  if (seenIds.has(id)) {
    throw new TypeError(`Duplicate Custom I/O provider ID: ${id}`);
  }
  seenIds.add(id);
  const label = requireText(
    provider.label,
    `Invalid Custom I/O provider label: ${id}`
  );
  if (!Array.isArray(provider.operations) || provider.operations.length === 0) {
    throw new TypeError(`Custom I/O provider requires operations: ${id}`);
  }
  const operationIds = new Set();
  const operations = provider.operations.map((operation) =>
    freezeOperation(id, operation, operationIds)
  );
  return Object.freeze({
    id,
    label,
    operations: Object.freeze(operations)
  });
}

export function createCustomIoRegistry(providers) {
  if (!Array.isArray(providers) || providers.length === 0) {
    throw new TypeError("Custom I/O registry requires at least one provider");
  }
  const providerIds = new Set();
  const frozenProviders = Object.freeze(
    providers.map((provider) => freezeProvider(provider, providerIds))
  );
  const providersById = new Map(
    frozenProviders.map((provider) => [provider.id, provider])
  );

  const getProvider = (providerId) => {
    const provider = providersById.get(providerId);
    if (!provider) {
      throw new RangeError(`Unknown Custom I/O provider: ${providerId}`);
    }
    return provider;
  };

  return Object.freeze({
    providers: frozenProviders,
    getProvider,
    getOperation(providerId, operationId) {
      const operation = getProvider(providerId).operations.find(
        (candidate) => candidate.id === operationId
      );
      if (!operation) {
        throw new RangeError(
          `Unknown Custom I/O operation: ${providerId}/${operationId}`
        );
      }
      return operation;
    }
  });
}
