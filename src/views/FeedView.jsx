import { useState, useEffect, useCallback, useMemo } from "react";
import { getFeedBooks } from "../services/booksApi";
import { getProfile } from "../services/profileApi";
import { StarRating } from "../components/StarRating";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatPostDate(dateString) {
  if (!dateString) return "";
  const normalized =
    dateString.includes("T") || dateString.endsWith("Z")
      ? dateString
      : `${dateString.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return "";

  const diffMs = Date.now() - parsed.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin >= 0 && diffMin < 1) return "agora";
  if (diffMin >= 1 && diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours >= 1 && diffHours < 24) return `há ${diffHours}h`;

  return parsed.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function FeedBookCover({ post }) {
  const [imgError, setImgError] = useState(false);

  if (post.capa && !imgError) {
    return (
      <img
        src={post.capa}
        alt={`Capa de ${post.titulo}`}
        className="feed-book-cover"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className="feed-book-cover-fallback" aria-hidden="true">
      <span className="feed-fallback-icon">📖</span>
      <span className="feed-fallback-title">{post.titulo}</span>
    </div>
  );
}

export function FeedView({
  currentUser,
  feedRefreshKey = 0,
  onCreateBook,
  onEditBook,
  onDeleteBook,
  onOpenProfile,
  onOpenLibrary,
}) {
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [incomingRequestsCount, setIncomingRequestsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAuthorId, setSelectedAuthorId] = useState("all");

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [feedData, profileData] = await Promise.all([
        getFeedBooks(),
        getProfile().catch(() => null),
      ]);
      setPosts(Array.isArray(feedData) ? feedData : []);
      setFriends(
        Array.isArray(profileData?.amigos) ? profileData.amigos : [],
      );
      setIncomingRequestsCount(
        Array.isArray(profileData?.solicitacoesRecebidas)
          ? profileData.solicitacoesRecebidas.length
          : 0,
      );
    } catch (err) {
      setError(err.message || "Não foi possível carregar o feed de reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getFeedBooks(), getProfile().catch(() => null)])
      .then(([feedData, profileData]) => {
        if (!active) return;
        setPosts(Array.isArray(feedData) ? feedData : []);
        setFriends(
          Array.isArray(profileData?.amigos) ? profileData.amigos : [],
        );
        setIncomingRequestsCount(
          Array.isArray(profileData?.solicitacoesRecebidas)
            ? profileData.solicitacoesRecebidas.length
            : 0,
        );
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message || "Não foi possível carregar o feed de reviews.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [feedRefreshKey]);

  const filteredPosts = useMemo(() => {
    if (selectedAuthorId === "all") return posts;
    const numericId = Number(selectedAuthorId);
    return posts.filter((post) => post.usuario_id === numericId);
  }, [posts, selectedAuthorId]);

  const handlePrimaryAction = onCreateBook || onOpenLibrary;

  if (loading) {
    return (
      <div className="empty-state">
        <p className="empty-icon" aria-hidden="true">
          ⏳
        </p>
        <h2>Carregando feed de reviews...</h2>
        <p>Buscando as publicações suas e dos seus amigos.</p>
      </div>
    );
  }

  return (
    <div className="feed-page">
      <section className="feed-composer-card" aria-label="Publicar review">
        <div className="feed-composer-left">
          <div className="feed-avatar feed-avatar--own" aria-hidden="true">
            {getInitials(currentUser?.nome)}
          </div>
          <div className="feed-composer-copy">
            <strong>O que você achou da sua última leitura?</strong>
            <span>
              Adicione um livro com nota e anotação para publicar no feed
            </span>
          </div>
        </div>
        {handlePrimaryAction && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePrimaryAction}
          >
            + Nova Review
          </button>
        )}
      </section>

      <section
        className="feed-stories-bar"
        aria-label="Filtrar publicações por perfil"
      >
        <button
          type="button"
          className={`feed-story-chip${selectedAuthorId === "all" ? " is-active" : ""}`}
          onClick={() => setSelectedAuthorId("all")}
        >
          <span className="feed-story-ring" aria-hidden="true">
            <span className="feed-story-avatar">✨</span>
          </span>
          <span className="feed-story-name">Todos</span>
        </button>

        {currentUser && (
          <button
            type="button"
            className={`feed-story-chip${selectedAuthorId === String(currentUser.id) ? " is-active" : ""}`}
            onClick={() => setSelectedAuthorId(String(currentUser.id))}
          >
            <span className="feed-story-ring" aria-hidden="true">
              <span className="feed-story-avatar">
                {getInitials(currentUser.nome)}
              </span>
            </span>
            <span className="feed-story-name">Você</span>
          </button>
        )}

        {friends.map((friend) => (
          <button
            key={friend.id}
            type="button"
            className={`feed-story-chip${selectedAuthorId === String(friend.id) ? " is-active" : ""}`}
            onClick={() => setSelectedAuthorId(String(friend.id))}
          >
            <span className="feed-story-ring" aria-hidden="true">
              <span className="feed-story-avatar">
                {getInitials(friend.nome)}
              </span>
            </span>
            <span className="feed-story-name">{friend.nome}</span>
          </button>
        ))}

        {onOpenProfile && (
          <button
            type="button"
            className="feed-story-chip feed-story-chip--add"
            onClick={onOpenProfile}
          >
            <span
              className="feed-story-ring feed-story-ring--dashed"
              aria-hidden="true"
            >
              <span className="feed-story-avatar">+</span>
            </span>
            <span className="feed-story-name">Amigos</span>
          </button>
        )}
      </section>

      {incomingRequestsCount > 0 && (
        <div className="feed-requests-banner" role="status">
          <span>
            Você tem{" "}
            <strong>
              {incomingRequestsCount}{" "}
              {incomingRequestsCount === 1
                ? "solicitação de amizade pendente"
                : "solicitações de amizade pendentes"}
            </strong>
            .
          </span>
          {onOpenProfile && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenProfile}
            >
              Ver no Perfil
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadFeed}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {filteredPosts.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon" aria-hidden="true">
            📚
          </p>
          <h2>
            {posts.length === 0
              ? "Nenhuma review no feed ainda"
              : "Nenhuma publicação para este filtro"}
          </h2>
          <p>
            {posts.length === 0
              ? "Adicione livros com sua nota e descrição na estante ou adicione amigos no perfil para acompanhar as leituras deles."
              : "Este perfil ainda não possui livros avaliados."}
          </p>
          <div className="header-actions" style={{ justifyContent: "center" }}>
            {posts.length === 0 ? (
              <>
                {handlePrimaryAction && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handlePrimaryAction}
                  >
                    + Publicar Primeira Review
                  </button>
                )}
                {onOpenProfile && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onOpenProfile}
                  >
                    Adicionar Amigos
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedAuthorId("all")}
              >
                Ver todas as reviews
              </button>
            )}
          </div>
        </div>
      ) : (
        <section className="feed-list" aria-label="Feed de reviews">
          {filteredPosts.map((post) => {
            const isOwn = post.usuario_id === currentUser?.id;
            const authorName =
              post.usuario_nome || (isOwn ? currentUser?.nome : "Leitor");
            const dateLabel = formatPostDate(post.created_at);

            return (
              <article key={post.id} className="feed-post-card">
                <header className="feed-post-header">
                  <div className="feed-post-author">
                    <div className="feed-avatar-ring" aria-hidden="true">
                      <span className="feed-avatar">
                        {getInitials(authorName)}
                      </span>
                    </div>
                    <div className="feed-author-meta">
                      <div className="feed-author-line">
                        <strong>{authorName}</strong>
                        {isOwn && <span className="feed-own-badge">Você</span>}
                      </div>
                      {dateLabel && (
                        <span className="feed-post-time">{dateLabel}</span>
                      )}
                    </div>
                  </div>

                  {isOwn && (onEditBook || onDeleteBook) && (
                    <div className="feed-post-actions">
                      {onEditBook && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEditBook(post)}
                        >
                          Editar
                        </button>
                      )}
                      {onDeleteBook && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteBook(post)}
                        >
                          Excluir
                        </button>
                      )}
                    </div>
                  )}
                </header>

                <div className="feed-book-showcase">
                  <FeedBookCover post={post} />
                  <div className="feed-book-details">
                    {post.genero && (
                      <span className="book-genre-tag">{post.genero}</span>
                    )}
                    <h3 className="feed-book-title">{post.titulo}</h3>
                    <p className="feed-book-author">por {post.autor}</p>
                    <div className="feed-book-rating">
                      <StarRating value={post.nota} readOnly size="md" />
                      <span className="feed-rating-label">
                        {post.nota} de 5 estrelas
                      </span>
                    </div>
                  </div>
                </div>

                <div className="feed-post-body">
                  <p className="feed-review-content">
                    {post.sinopse ||
                      "Nenhuma anotação adicionada para este livro."}
                  </p>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
