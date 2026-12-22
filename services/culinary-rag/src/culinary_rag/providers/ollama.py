"""Ollama adapters using its local HTTP API and the Python standard library."""

import json
import math
import socket
import time
from collections.abc import Callable, Mapping, Sequence
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from culinary_rag.providers.base import (
    ChatMessage,
    ChatResponse,
    EmbeddingResponse,
)
from culinary_rag.providers.errors import (
    ProviderRequestError,
    ProviderResponseError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)


JsonObject = dict[str, Any]
PostJson = Callable[[str, JsonObject], JsonObject]


class UrllibJsonTransport:
    """Small JSON POST transport with bounded retries and safe errors."""

    def __init__(
        self,
        base_url: str,
        *,
        timeout_seconds: float = 120.0,
        max_retries: int = 1,
        backoff_seconds: float = 0.25,
        opener: Callable[..., Any] = urlopen,
        sleeper: Callable[[float], None] = time.sleep,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout_seconds
        self._max_retries = max_retries
        self._backoff = backoff_seconds
        self._opener = opener
        self._sleep = sleeper

    def post_json(self, path: str, payload: JsonObject) -> JsonObject:
        """POST JSON and parse a mapping response without logging request content."""
        url = f"{self._base_url}/{path.lstrip('/')}"
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        request = Request(
            url,
            data=body,
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            method="POST",
        )

        for attempt in range(self._max_retries + 1):
            try:
                with self._opener(request, timeout=self._timeout) as response:
                    raw = response.read()
                break
            except HTTPError as exc:
                if exc.code in {500, 502, 503, 504} and attempt < self._max_retries:
                    self._sleep(self._backoff * (2**attempt))
                    continue
                if exc.code in {500, 502, 503, 504}:
                    raise ProviderUnavailableError(
                        f"Ollama returned server status {exc.code}."
                    ) from None
                raise ProviderRequestError(
                    f"Ollama rejected the request with status {exc.code}."
                ) from None
            except (TimeoutError, socket.timeout):
                if attempt < self._max_retries:
                    self._sleep(self._backoff * (2**attempt))
                    continue
                raise ProviderTimeoutError(
                    f"Ollama request timed out after {self._timeout:g} seconds."
                ) from None
            except URLError as exc:
                reason = getattr(exc, "reason", None)
                is_timeout = isinstance(reason, (TimeoutError, socket.timeout))
                if attempt < self._max_retries:
                    self._sleep(self._backoff * (2**attempt))
                    continue
                if is_timeout:
                    raise ProviderTimeoutError(
                        f"Ollama request timed out after {self._timeout:g} seconds."
                    ) from None
                raise ProviderUnavailableError(
                    "Ollama is unavailable; confirm that the local Ollama service is running."
                ) from None
        else:  # pragma: no cover - loop always breaks or raises
            raise ProviderUnavailableError("Ollama request failed.")

        try:
            parsed = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ProviderResponseError("Ollama returned invalid JSON.") from None
        if not isinstance(parsed, dict):
            raise ProviderResponseError("Ollama returned a non-object JSON response.")
        return parsed


class OllamaChatModel:
    """ChatModel adapter for Ollama's /api/chat endpoint."""

    def __init__(
        self,
        model_name: str,
        transport: PostJson,
    ) -> None:
        self._model_name = model_name
        self._post_json = transport

    @property
    def model_name(self) -> str:
        return self._model_name

    def complete(
        self,
        messages: Sequence[ChatMessage],
        *,
        temperature: float | None = None,
    ) -> ChatResponse:
        if not messages:
            raise ValueError("At least one chat message is required.")
        serialized: list[dict[str, str]] = []
        for message in messages:
            if not message.content.strip():
                raise ValueError("Chat message content must not be empty.")
            serialized.append({"role": message.role, "content": message.content})

        payload: JsonObject = {
            "model": self._model_name,
            "messages": serialized,
            "stream": False,
        }
        if temperature is not None:
            if not 0.0 <= temperature <= 2.0:
                raise ValueError("temperature must be between 0.0 and 2.0.")
            payload["options"] = {"temperature": temperature}

        response = self._post_json("/api/chat", payload)
        message_data = response.get("message")
        if not isinstance(message_data, Mapping):
            raise ProviderResponseError("Ollama chat response is missing its message object.")
        content = message_data.get("content")
        model = response.get("model", self._model_name)
        done = response.get("done")
        if not isinstance(content, str) or not isinstance(model, str) or not isinstance(done, bool):
            raise ProviderResponseError("Ollama chat response has invalid required fields.")

        prompt_tokens = _optional_nonnegative_int(response.get("prompt_eval_count"))
        output_tokens = _optional_nonnegative_int(response.get("eval_count"))
        return ChatResponse(
            content=content,
            model=model,
            done=done,
            prompt_tokens=prompt_tokens,
            output_tokens=output_tokens,
        )


class OllamaEmbeddingModel:
    """EmbeddingModel adapter for Ollama's /api/embed endpoint."""

    def __init__(
        self,
        model_name: str,
        transport: PostJson,
        *,
        batch_size: int = 16,
    ) -> None:
        if batch_size < 1:
            raise ValueError("batch_size must be at least 1.")
        self._model_name = model_name
        self._post_json = transport
        self._batch_size = batch_size

    @property
    def model_name(self) -> str:
        return self._model_name

    def embed(self, texts: Sequence[str]) -> EmbeddingResponse:
        if any(not isinstance(text, str) or not text.strip() for text in texts):
            raise ValueError("Embedding inputs must be non-empty strings.")
        if not texts:
            return EmbeddingResponse(model=self._model_name, embeddings=())

        all_vectors: list[tuple[float, ...]] = []
        response_model = self._model_name
        for start in range(0, len(texts), self._batch_size):
            batch = list(texts[start : start + self._batch_size])
            response = self._post_json(
                "/api/embed",
                {"model": self._model_name, "input": batch},
            )
            model = response.get("model", self._model_name)
            vectors = response.get("embeddings")
            if not isinstance(model, str) or not isinstance(vectors, list):
                raise ProviderResponseError("Ollama embedding response has invalid required fields.")
            if len(vectors) != len(batch):
                raise ProviderResponseError(
                    "Ollama returned a different number of vectors than input texts."
                )
            parsed_vectors = [_parse_vector(vector) for vector in vectors]
            dimensions = {len(vector) for vector in parsed_vectors}
            if len(dimensions) != 1:
                raise ProviderResponseError("Ollama returned inconsistent vector dimensions.")
            if all_vectors and parsed_vectors and len(parsed_vectors[0]) != len(all_vectors[0]):
                raise ProviderResponseError("Ollama changed embedding dimensions between batches.")
            all_vectors.extend(parsed_vectors)
            response_model = model

        return EmbeddingResponse(
            model=response_model,
            embeddings=tuple(all_vectors),
        )


def _parse_vector(value: Any) -> tuple[float, ...]:
    if not isinstance(value, list) or not value:
        raise ProviderResponseError("Ollama returned an empty or invalid embedding vector.")
    parsed: list[float] = []
    for item in value:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise ProviderResponseError("Ollama embedding vector contains a non-numeric value.")
        number = float(item)
        if not math.isfinite(number):
            raise ProviderResponseError("Ollama embedding vector contains a non-finite value.")
        parsed.append(number)
    return tuple(parsed)


def _optional_nonnegative_int(value: Any) -> int | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ProviderResponseError("Ollama token usage field is invalid.")
    return value
