"""Error types that map cleanly onto HTTP status codes in the API layer."""


class WoobiAIError(Exception):
    status_code = 500
    code = "internal_error"

    def __init__(self, message: str, details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.details = details or {}


class InvalidImageError(WoobiAIError):
    status_code = 400
    code = "invalid_image"


class PayloadTooLargeError(WoobiAIError):
    status_code = 413
    code = "payload_too_large"


class ModelUnavailableError(WoobiAIError):
    """Weights are missing or the model cannot run on this machine."""

    status_code = 503
    code = "model_unavailable"


class ResourceError(WoobiAIError):
    """Not enough RAM / VRAM / disk to run the request safely."""

    status_code = 503
    code = "insufficient_resources"


class NotSupportedError(WoobiAIError):
    status_code = 501
    code = "not_supported"
