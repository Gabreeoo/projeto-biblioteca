import { useState } from "react";
import { StarRating } from "./StarRating";

export function ReviewModal({
  isOpen,
  initialReview,
  books = [],
  onClose,
  onSave,
  onOpenLibrary,
}) {
  const isEditing = Boolean(initialReview);
  const [livroId, setLivroId] = useState(() =>
    initialReview?.livro_id
      ? String(initialReview.livro_id)
      : books[0]?.id
        ? String(books[0].id)
        : "",
  );
  const [titulo, setTitulo] = useState(() => initialReview?.titulo || "");
  const [conteudo, setConteudo] = useState(() => initialReview?.conteudo || "");
  const [nota, setNota] = useState(() => Number(initialReview?.nota) || 5);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedContent = conteudo.trim();
    if (!isEditing && !livroId) {
      setError("Selecione um livro da sua estante.");
      return;
    }
    if (!trimmedContent) {
      setError("Escreva o texto da sua review.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        livroId: isEditing ? initialReview.livro_id : Number(livroId),
        titulo: titulo.trim(),
        conteudo: trimmedContent,
        nota,
      });
    } catch (err) {
      setError(err.message || "Não foi possível salvar a review.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content modal-auth"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="review-modal-title">
            {isEditing ? "Editar Review" : "Publicar Nova Review"}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        {!isEditing && books.length === 0 ? (
          <div className="review-modal-empty">
            <p>
              Você precisa ter pelo menos um livro na sua estante para publicar
              uma review no feed.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancelar
              </button>
              {onOpenLibrary && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    onOpenLibrary();
                  }}
                >
                  Ir para Minha Estante
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="book-form">
            {isEditing ? (
              <div className="field">
                <span>Livro</span>
                <input
                  type="text"
                  value={`${initialReview.livro_titulo}${initialReview.livro_autor ? ` — ${initialReview.livro_autor}` : ""}`}
                  disabled
                  aria-label="Livro"
                />
              </div>
            ) : (
              <label className="field">
                <span>Livro da sua estante</span>
                <select
                  value={livroId}
                  onChange={(e) => setLivroId(e.target.value)}
                  required
                >
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.titulo} — {book.autor}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="field">
              <span>Sua nota</span>
              <StarRating value={nota} onChange={setNota} size="lg" />
            </div>

            <label className="field">
              <span>Título da review (opcional)</span>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Uma leitura inesquecível"
                maxLength={120}
              />
            </label>

            <label className="field">
              <span>Sua review</span>
              <textarea
                rows={4}
                value={conteudo}
                onChange={(e) => setConteudo(e.target.value)}
                placeholder="Conte para seus amigos o que achou deste livro..."
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? "Publicando..."
                  : isEditing
                    ? "Salvar Alterações"
                    : "Publicar Review"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
