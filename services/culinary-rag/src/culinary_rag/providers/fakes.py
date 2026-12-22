"""Deterministic test doubles; never use these vectors for semantic retrieval."""

import hashlib
from collections.abc import Sequence

from culinary_rag.providers.base import (
    ChatMessage,
    ChatResponse,
    EmbeddingResponse,
)


class FakeChatModel:
    """A configurable chat double that records calls and returns a fixed response."""

    def __init__(self, reply: str = "fake response", model_name: str = "fake-chat-v1") -> None:
        self._reply = reply
        self._model_name = model_name
        self.calls: list[tuple[tuple[ChatMessage, ...], float | None]] = []

    @property
    def model_name(self) -> str:
        return self._model_name

    def complete(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float | None = None,
    ) -> ChatResponse:
        self.calls.append((tuple(messages), temperature))
        return ChatResponse(
            content=self._reply,
            model=self._model_name,
            done=True,
            prompt_tokens=None,
            output_tokens=None,
        )


class FakeEmbeddingModel:
    """Deterministic hash-derived vectors for tests, not meaningful embeddings."""

    def __init__(self, dimension: int = 8, model_name: str = "fake-hash-embedding-v1") -> None:
        if dimension < 1:
            raise ValueError("dimension must be at least 1.")
        self._dimension = dimension
        self._model_name = model_name

    @property
    def model_name(self) -> str:
        return self._model_name

    def embed(self, texts: Sequence[str]) -> EmbeddingResponse:
        if any(not isinstance(text, str) for text in texts):
            raise ValueError("Embedding inputs must be strings.")
        vectors: list[tuple[float, ...]] = []
        for text in texts:
            digest = hashlib.sha256(text.encode("utf-8")).digest()
            values = tuple(
                int.from_bytes(digest[index : index + 4], "big") / 4_294_967_295
                for index in range(0, self._dimension * 4, 4)
            )
            vectors.append(values)
        return EmbeddingResponse(model=self._model_name, embeddings=tuple(vectors))
