"""Provider contract and Ollama adapter tests; all tests run without Ollama."""

import json
from typing import Any

import pytest
from pydantic import ValidationError

from culinary_rag.config import Settings
from culinary_rag.providers.base import ChatMessage, ChatModel, EmbeddingModel
from culinary_rag.providers.errors import ProviderResponseError
from culinary_rag.providers.factory import create_providers
from culinary_rag.providers.fakes import FakeChatModel, FakeEmbeddingModel
from culinary_rag.providers.ollama import (
    OllamaChatModel,
    OllamaEmbeddingModel,
    UrllibJsonTransport,
)


def test_fake_providers_satisfy_the_protocols() -> None:
    chat: ChatModel = FakeChatModel("hello")
    embeddings: EmbeddingModel = FakeEmbeddingModel(dimension=12)

    answer = chat.complete([ChatMessage(role="user", content="Hello")])
    vectors = embeddings.embed(["paneer", "chapati"])

    assert answer.content == "hello"
    assert answer.model == "fake-chat-v1"
    assert vectors.dimension == 12
    assert len(vectors.embeddings) == 2
    assert vectors.embeddings == FakeEmbeddingModel(dimension=12).embed(
        ["paneer", "chapati"]
    ).embeddings


def test_factory_is_configuration_driven_and_does_not_connect() -> None:
    settings = Settings(_env_file=None)
    providers = create_providers(settings)

    assert providers.chat.model_name == settings.chat_model
    assert providers.embeddings.model_name == settings.embedding_model


def test_ollama_chat_request_and_response_normalization() -> None:
    calls: list[tuple[str, dict[str, Any]]] = []

    def fake_post(path: str, payload: dict[str, Any]) -> dict[str, Any]:
        calls.append((path, payload))
        return {
            "model": "qwen-test",
            "message": {"role": "assistant", "content": "Use a low flame."},
            "done": True,
            "prompt_eval_count": 15,
            "eval_count": 7,
        }

    model = OllamaChatModel("qwen-test", fake_post)
    result = model.complete(
        [
            ChatMessage(role="system", content="Be precise."),
            ChatMessage(role="user", content="How do I cook dal?"),
        ],
        temperature=0.2,
    )

    assert calls[0][0] == "/api/chat"
    assert calls[0][1]["stream"] is False
    assert calls[0][1]["options"] == {"temperature": 0.2}
    assert result.content == "Use a low flame."
    assert result.prompt_tokens == 15
    assert result.output_tokens == 7


def test_ollama_embedding_batches_and_preserves_input_order() -> None:
    calls: list[list[str]] = []

    def fake_post(path: str, payload: dict[str, Any]) -> dict[str, Any]:
        assert path == "/api/embed"
        batch = payload["input"]
        calls.append(batch)
        return {
            "model": "embed-test",
            "embeddings": [[float(len(text)), 1.0] for text in batch],
        }

    model = OllamaEmbeddingModel("embed-test", fake_post, batch_size=2)
    result = model.embed(["a", "bb", "ccc"])

    assert calls == [["a", "bb"], ["ccc"]]
    assert result.model == "embed-test"
    assert result.dimension == 2
    assert result.embeddings == ((1.0, 1.0), (2.0, 1.0), (3.0, 1.0))


@pytest.mark.parametrize(
    "response",
    [
        {},
        {"message": None, "done": True},
        {"message": {"content": 12}, "done": True},
        {"message": {"content": "ok"}, "done": "yes"},
    ],
)
def test_chat_adapter_rejects_malformed_responses(response: dict[str, Any]) -> None:
    model = OllamaChatModel("qwen-test", lambda _path, _payload: response)

    with pytest.raises(ProviderResponseError):
        model.complete([ChatMessage(role="user", content="Hi")])


@pytest.mark.parametrize(
    "vectors",
    [
        [[1.0, 2.0]],
        [[1.0, 2.0], [1.0]],
        [[1.0, float("nan")], [1.0, 2.0]],
        [["bad", 1.0]],
    ],
)
def test_embedding_adapter_rejects_malformed_vectors(vectors: list[Any]) -> None:
    model = OllamaEmbeddingModel(
        "embed-test",
        lambda _path, _payload: {"model": "embed-test", "embeddings": vectors},
    )

    with pytest.raises(ProviderResponseError):
        model.embed(["first", "second"] if len(vectors) == 2 else ["first"])


def test_transport_rejects_invalid_json(monkeypatch: pytest.MonkeyPatch) -> None:
    class Response:
        def __enter__(self) -> "Response":
            return self

        def __exit__(self, *_args: object) -> None:
            return None

        def read(self) -> bytes:
            return b"not-json"

    transport = UrllibJsonTransport("http://127.0.0.1:11434", max_retries=0)
    monkeypatch.setattr("culinary_rag.providers.ollama.urlopen", lambda *_a, **_k: Response())

    with pytest.raises(ProviderResponseError):
        transport.post_json("/api/chat", {"model": "test"})


def test_transport_retries_timeout_then_succeeds() -> None:
    attempts = 0
    sleeps: list[float] = []

    class Response:
        def __enter__(self) -> "Response":
            return self

        def __exit__(self, *_args: object) -> None:
            return None

        def read(self) -> bytes:
            return json.dumps({"status": "ok"}).encode()

    def opener(*_args: object, **_kwargs: object) -> Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise TimeoutError()
        return Response()

    transport = UrllibJsonTransport(
        "http://127.0.0.1:11434",
        max_retries=1,
        sleeper=sleeps.append,
        opener=opener,
    )

    assert transport.post_json("/api/chat", {}) == {"status": "ok"}
    assert attempts == 2
    assert sleeps == [0.25]


def test_non_loopback_ollama_url_is_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, ollama_base_url="http://example.com:11434")
