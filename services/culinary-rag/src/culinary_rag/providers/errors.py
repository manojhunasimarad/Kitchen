"""Provider errors with safe, content-free messages."""


class ProviderError(RuntimeError):
    """Base exception for model provider failures."""


class ProviderUnavailableError(ProviderError):
    """The configured provider could not be reached or returned a server error."""


class ProviderTimeoutError(ProviderError):
    """The provider did not respond within the configured timeout."""


class ProviderRequestError(ProviderError):
    """The provider rejected a well-formed request."""


class ProviderResponseError(ProviderError):
    """The provider response was malformed or inconsistent."""
