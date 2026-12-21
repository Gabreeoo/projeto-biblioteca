import { useState, useEffect, useCallback } from "react";
import {
  getProfile,
  addFriend,
  removeFriend,
  acceptFriendRequest,
  declineFriendRequest,
} from "../services/profileApi";
import { StarRating } from "../components/StarRating";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(dateString) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ProfileView({ currentUser, books = [], onBackToLibrary }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [friendEmail, setFriendEmail] = useState("");
  const [friendFeedback, setFriendFeedback] = useState({ type: "", text: "" });
  const [isAddingFriend, setIsAddingFriend] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getProfile();
      setProfile(data);
    } catch (err) {
      setError(err.message || "Não foi possível carregar o perfil.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data) => {
        if (active) {
          setProfile(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Não foi possível carregar o perfil.");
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
  }, []);

  const user = profile?.usuario || currentUser;
  const friends = profile?.amigos || [];
  const incomingRequests = profile?.solicitacoesRecebidas || [];
  const sentRequests = profile?.solicitacoesEnviadas || [];
  const friendsCount = profile?.amigosCount ?? friends.length;

  const handleAddFriend = async (e) => {
    e.preventDefault();
    const email = friendEmail.trim();
    if (!email) return;

    setIsAddingFriend(true);
    setFriendFeedback({ type: "", text: "" });
    try {
      const result = await addFriend(email);
      if (result.autoAccepted && result.amigo) {
        setProfile((prev) => ({
          ...prev,
          amigos: [result.amigo, ...(prev?.amigos || [])],
          amigosCount: result.amigosCount,
          solicitacoesRecebidas: (prev?.solicitacoesRecebidas || []).filter(
            (s) => s.remetente_id !== result.amigo.id,
          ),
        }));
        setFriendFeedback({
          type: "success",
          text: `Você e ${result.amigo.nome} agora são amigos!`,
        });
      } else if (result.solicitacao) {
        setProfile((prev) => ({
          ...prev,
          solicitacoesEnviadas: [
            result.solicitacao,
            ...(prev?.solicitacoesEnviadas || []),
          ],
        }));
        setFriendFeedback({
          type: "success",
          text: `Solicitação de amizade enviada para ${result.solicitacao.nome}!`,
        });
      } else if (result.amigo) {
        setProfile((prev) => ({
          ...prev,
          amigos: [result.amigo, ...(prev?.amigos || [])],
          amigosCount: result.amigosCount,
        }));
        setFriendFeedback({
          type: "success",
          text: `${result.amigo.nome} foi adicionado(a) aos seus amigos!`,
        });
      }
      setFriendEmail("");
    } catch (err) {
      setFriendFeedback({
        type: "error",
        text: err.message || "Não foi possível enviar a solicitação.",
      });
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleAcceptRequest = async (solicitacao) => {
    setFriendFeedback({ type: "", text: "" });
    try {
      const result = await acceptFriendRequest(solicitacao.id);
      setProfile((prev) => ({
        ...prev,
        amigos: [result.amigo, ...(prev?.amigos || [])],
        amigosCount: result.amigosCount,
        solicitacoesRecebidas: (prev?.solicitacoesRecebidas || []).filter(
          (s) => s.id !== solicitacao.id,
        ),
      }));
      setFriendFeedback({
        type: "success",
        text: `Você e ${result.amigo.nome} agora são amigos!`,
      });
    } catch (err) {
      setFriendFeedback({
        type: "error",
        text: err.message || "Não foi possível aceitar a solicitação.",
      });
    }
  };

  const handleDeclineRequest = async (solicitacaoId, type = "incoming") => {
    setFriendFeedback({ type: "", text: "" });
    try {
      await declineFriendRequest(solicitacaoId);
      setProfile((prev) => ({
        ...prev,
        solicitacoesRecebidas:
          type === "incoming"
            ? (prev?.solicitacoesRecebidas || []).filter(
                (s) => s.id !== solicitacaoId,
              )
            : prev?.solicitacoesRecebidas || [],
        solicitacoesEnviadas:
          type === "sent"
            ? (prev?.solicitacoesEnviadas || []).filter(
                (s) => s.id !== solicitacaoId,
              )
            : prev?.solicitacoesEnviadas || [],
      }));
    } catch (err) {
      setFriendFeedback({
        type: "error",
        text: err.message || "Não foi possível remover a solicitação.",
      });
    }
  };

  const handleRemoveFriend = async (amigoId) => {
    setFriendFeedback({ type: "", text: "" });
    try {
      const result = await removeFriend(amigoId);
      setProfile((prev) => ({
        ...prev,
        amigos: (prev?.amigos || []).filter((a) => a.id !== amigoId),
        amigosCount: result.amigosCount,
      }));
    } catch (err) {
      setFriendFeedback({
        type: "error",
        text: err.message || "Não foi possível remover amigo.",
      });
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <p className="empty-icon" aria-hidden="true">
          ⏳
        </p>
        <h2>Carregando perfil...</h2>
        <p>Buscando seus dados, amigos e livros.</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-top-bar">
        {onBackToLibrary && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onBackToLibrary}
          >
            ← Voltar para a Estante
          </button>
        )}
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadProfile}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <section className="profile-hero-card" aria-label="Informações do usuário">
        <div className="profile-user-info">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(user?.nome)}
          </div>
          <div>
            <h2>{user?.nome}</h2>
            <p className="profile-email">{user?.email}</p>
            {user?.created_at && (
              <p className="profile-member-since">
                Membro desde {formatDate(user.created_at)}
              </p>
            )}
          </div>
        </div>

        <div className="profile-stats">
          <div className="profile-stat-card">
            <strong data-testid="friends-count">{friendsCount}</strong>
            <span>
              {friendsCount === 1 ? "amigo adicionado" : "amigos adicionados"}
            </span>
          </div>
          <div className="profile-stat-card">
            <strong data-testid="books-reviews-count">{books.length}</strong>
            <span>
              {books.length === 1 ? "livro avaliado" : "livros avaliados"}
            </span>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <section className="profile-section" aria-label="Amigos">
          <div className="profile-section-header">
            <div>
              <h3>Amigos</h3>
              <p className="profile-section-subtitle">
                {friendsCount === 0
                  ? "Nenhum amigo adicionado ainda"
                  : `${friendsCount} ${friendsCount === 1 ? "amigo conectado" : "amigos conectados"}`}
              </p>
            </div>
          </div>

          <form className="friend-add-form" onSubmit={handleAddFriend}>
            <input
              type="email"
              className="search-input"
              placeholder="E-mail do amigo..."
              aria-label="E-mail do amigo"
              value={friendEmail}
              onChange={(e) => setFriendEmail(e.target.value)}
              required
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isAddingFriend}
            >
              {isAddingFriend ? "Adicionando..." : "Adicionar"}
            </button>
          </form>

          {friendFeedback.text && (
            <p
              className={
                friendFeedback.type === "error"
                  ? "form-error"
                  : "profile-feedback-success"
              }
              role={friendFeedback.type === "error" ? "alert" : "status"}
            >
              {friendFeedback.text}
            </p>
          )}

          {incomingRequests.length > 0 && (
            <div
              className="friend-requests-block"
              aria-label="Solicitações de amizade recebidas"
            >
              <h4 className="friend-requests-title">
                Solicitações recebidas ({incomingRequests.length})
              </h4>
              <ul className="friends-list">
                {incomingRequests.map((req) => (
                  <li key={req.id} className="friend-item">
                    <div className="friend-item-info">
                      <span className="friend-avatar" aria-hidden="true">
                        {getInitials(req.nome)}
                      </span>
                      <div>
                        <strong>{req.nome}</strong>
                        <span>{req.email}</span>
                      </div>
                    </div>
                    <div className="friend-request-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAcceptRequest(req)}
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDeclineRequest(req.id, "incoming")}
                      >
                        Recusar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sentRequests.length > 0 && (
            <div
              className="friend-requests-block"
              aria-label="Solicitações de amizade enviadas"
            >
              <h4 className="friend-requests-title">
                Solicitações enviadas ({sentRequests.length})
              </h4>
              <ul className="friends-list">
                {sentRequests.map((req) => (
                  <li key={req.id} className="friend-item">
                    <div className="friend-item-info">
                      <span className="friend-avatar" aria-hidden="true">
                        {getInitials(req.nome)}
                      </span>
                      <div>
                        <strong>{req.nome}</strong>
                        <span>Pendente · {req.email}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDeclineRequest(req.id, "sent")}
                    >
                      Cancelar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {friends.length === 0 ? (
            <div className="profile-empty-box">
              <p>Adicione leitores pelo e-mail cadastrado para vê-los aqui.</p>
            </div>
          ) : (
            <ul className="friends-list">
              {friends.map((friend) => (
                <li key={friend.id} className="friend-item">
                  <div className="friend-item-info">
                    <span className="friend-avatar" aria-hidden="true">
                      {getInitials(friend.nome)}
                    </span>
                    <div>
                      <strong>{friend.nome}</strong>
                      <span>{friend.email}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleRemoveFriend(friend.id)}
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="profile-section"
          aria-label="Livros, notas e anotações"
        >
          <div className="profile-section-header">
            <div>
              <h3>Resenhas e Anotações</h3>
              <p className="profile-section-subtitle">
                Livros da sua estante com suas notas e anotações
              </p>
            </div>
          </div>

          {books.length === 0 ? (
            <div className="profile-empty-box">
              <p>
                Nenhum livro adicionado à estante ainda. Adicione livros na sua
                estante para ver suas notas e anotações aqui.
              </p>
            </div>
          ) : (
            <div className="reviews-list">
              {books.map((book) => (
                <article key={book.id} className="review-card">
                  <div className="review-card-header">
                    <div className="review-book-meta">
                      {book.capa ? (
                        <img
                          src={book.capa}
                          alt={`Capa de ${book.titulo}`}
                          className="review-book-cover"
                        />
                      ) : (
                        <div
                          className="review-book-cover-fallback"
                          aria-hidden="true"
                        >
                          📖
                        </div>
                      )}
                      <div>
                        <h4>{book.titulo}</h4>
                        <p className="review-book-author">
                          {book.autor}
                          {book.genero ? ` • ${book.genero}` : ""}
                        </p>
                        <div className="review-rating-row">
                          <StarRating value={book.nota} readOnly size="sm" />
                          <span className="review-date">
                            {book.nota} de 5 estrelas
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="review-content">
                    {book.sinopse ||
                      "Nenhuma anotação adicionada para este livro."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
