"""Provider construction from application settings."""

from dataclasses import dataclass

from culinary_rag.config import Settings
from culinary_rag.providers.base import ChatModel, EmbeddingModel
from culinary_rag.providers.ollama import (
    OllamaChatModel,
    OllamaEmbeddingModel,
    UrllibJsonTransport,
)


@dataclass(frozen=True, slots=True)
class ProviderBundle:
    """The interfaces used by agents and retrieval."""

    chat: ChatModel
    embeddings: EmbeddingModel


def create_providers(settings: Settings) -> ProviderBundle:
    """Build provider adapters without making a network request.

    Ollama is the first adapter. Future providers can be registered here without
    changing consumers of ChatModel or EmbeddingModel.
    """
    transport = UrllibJsonTransport(
        str(settings.ollama_base_url),
        timeout_seconds=settings.ollama_timeout_seconds,
        max_retries=settings.ollama_max_retries,
    )
    return ProviderBundle(
        chat=OllamaChatModel(settings.chat_model, transport.post_json),
        embeddings=OllamaEmbeddingModel(
            settings.embedding_model,
            transport.post_json,
            batch_size=settings.embedding_batch_size,
        ),
    )
