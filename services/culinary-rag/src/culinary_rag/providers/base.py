"""Provider-neutral types and interfaces.

Agents, retrieval and application services depend on these protocols rather than
on an Ollama-specific client or an SDK from a model vendor.
"""

from dataclasses import dataclass
from typing import Literal, Protocol, Sequence


MessageRole = Literal["system", "user", "assistant", "tool"]


@dataclass(frozen=True, slots=True)
class ChatMessage:
    """One message in a model conversation."""

    role: MessageRole
    content: str


@dataclass(frozen=True, slots=True)
class ChatResponse:
    """Normalized output from a chat model."""

    content: str
    model: str
    done: bool
    prompt_tokens: int | None = None
    output_tokens: int | None = None


@dataclass(frozen=True, slots=True)
class EmbeddingResponse:
    """Embeddings plus the model identity and vector dimension."""

    model: str
    embeddings: tuple[tuple[float, ...], ...]

    @property
    def dimension(self) -> int | None:
        """Return vector dimension, or None for an empty input."""
        return len(self.embeddings[0]) if self.embeddings else None


class ChatModel(Protocol):
    """Synchronous chat interface; implementations must be safe to inject."""

    @property
    def model_name(self) -> str:
        """Configured model identifier."""

    def complete(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float | None = None,
    ) -> ChatResponse:
        """Generate one non-streaming assistant response."""


class EmbeddingModel(Protocol):
    """Synchronous batch embedding interface."""

    @property
    def model_name(self) -> str:
        """Configured model identifier."""

    def embed(self, texts: Sequence[str]) -> EmbeddingResponse:
        """Embed texts in input order and return one vector per input."""
