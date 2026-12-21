import { useState, useEffect, useMemo, useCallback } from "react";
import {
  getBooks,
  createBook,
  updateBook,
  deleteBook,
} from "../services/booksApi";
import {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser,
} from "../services/usersApi";
import { BookCard } from "../components/BookCard";
import { BookModal } from "../components/BookModal";
import { BookDetailModal } from "../components/BookDetailModal";
import { ConfirmDeleteModal } from "../components/ConfirmDeleteModal";
import { LoginModal } from "../components/LoginModal";
import { RegisterModal } from "../components/RegisterModal";
import { FeedView } from "./FeedView";
import { ProfileView } from "./ProfileView";

const THEME_STORAGE_KEY = "biblioteca_theme";

function getInitialDarkMode() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {
    // Ignore storage access errors
  }
  return Boolean(window.matchMedia?.("(prefers-color-scheme: dark)")?.matches);
}

export function LibraryView({ initialPage = "library" }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [bookToDelete, setBookToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [registerSuccess, setRegisterSuccess] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(getInitialDarkMode);
  const [activePage, setActivePage] = useState(initialPage);
  const [feedRefreshKey, setFeedRefreshKey] = useState(0);

  useEffect(() => {
    const theme = isDarkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [isDarkMode]);

  const loadInitialBooks = useCallback(async () => {
    try {
      const data = await getBooks();
      setBooks(data);
      setError("");
    } catch (err) {
      setError(
        err.message || "Não foi possível conectar ao servidor da biblioteca.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBooks = useCallback(() => {
    setLoading(true);
    setError("");
    return loadInitialBooks();
  }, [loadInitialBooks]);

  useEffect(() => {
    let active = true;
    refreshSession()
      .then((session) => {
        if (!active) return null;
        if (!session?.user) {
          setCurrentUser(null);
          setBooks([]);
          setLoading(false);
          return null;
        }
        setCurrentUser(session.user);
        return getBooks();
      })
      .then((data) => {
        if (active && data) {
          setBooks(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              "Não foi possível conectar ao servidor da biblioteca.",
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
  }, []);

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return books.filter((book) => {
      const matchesQuery =
        !query ||
        book.titulo.toLowerCase().includes(query) ||
        book.autor.toLowerCase().includes(query) ||
        (book.genero && book.genero.toLowerCase().includes(query));
      const matchesRating = book.nota >= minRating;
      return matchesQuery && matchesRating;
    });
  }, [books, search, minRating]);

  const averageRating = useMemo(() => {
    if (books.length === 0) return "0.0";
    const sum = books.reduce((acc, b) => acc + Number(b.nota || 0), 0);
    return (sum / books.length).toFixed(1);
  }, [books]);

  const handleOpenCreate = () => {
    setEditingBook(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (book) => {
    setSelectedBook(null);
    setEditingBook(book);
    setIsFormOpen(true);
  };

  const handleSaveBook = async (bookData) => {
    setError("");
    try {
      if (editingBook) {
        const updated = await updateBook(editingBook.id, bookData);
        setBooks((prev) =>
          prev.map((b) => (b.id === editingBook.id ? updated : b)),
        );
      } else {
        const created = await createBook(bookData);
        setBooks((prev) => [created, ...prev]);
      }
      setIsFormOpen(false);
      setEditingBook(null);
      setFeedRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message || "Erro ao salvar o livro.");
    }
  };

  const handleRequestDeleteBook = (book) => {
    setBookToDelete(book);
  };

  const handleConfirmDeleteBook = async (book) => {
    setError("");
    setIsDeleting(true);
    try {
      await deleteBook(book.id);
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      if (selectedBook?.id === book.id) {
        setSelectedBook(null);
      }
      setBookToDelete(null);
      setFeedRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message || "Erro ao excluir o livro.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRegisterUser = async (userData) => {
    const session = await registerUser(userData);
    setCurrentUser(session.user);
    setRegisterSuccess(
      `Conta criada com sucesso! Bem-vindo(a), ${session.user.nome}.`,
    );
    setIsRegisterOpen(false);
    await fetchBooks();
  };

  const handleLoginUser = async (credentials) => {
    const session = await loginUser(credentials);
    setCurrentUser(session.user);
    setRegisterSuccess("");
    setIsLoginOpen(false);
    await fetchBooks();
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setBooks([]);
    setSelectedBook(null);
    setEditingBook(null);
    setRegisterSuccess("");
    setError("");
    setActivePage(initialPage);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div>
              <h1>Minha Biblioteca</h1>
              <p>Seus livros criados, capas e avaliações pessoais</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              role="switch"
              aria-checked={isDarkMode}
              aria-label="Modo noturno"
              title={
                isDarkMode ? "Desativar modo noturno" : "Ativar modo noturno"
              }
              className={`theme-toggle${isDarkMode ? " is-on" : ""}`}
              onClick={() => setIsDarkMode((prev) => !prev)}
            >
              <span className="theme-toggle-track" aria-hidden="true">
                <span className="theme-toggle-thumb" />
              </span>
              <span aria-hidden="true">{isDarkMode ? "🌙" : "☀️"}</span>
            </button>
            {currentUser ? (
              <>
                <span className="user-badge">Olá, {currentUser.nome}</span>
                <button
                  type="button"
                  className={
                    activePage === "feed"
                      ? "btn btn-primary"
                      : "btn btn-secondary"
                  }
                  onClick={() => setActivePage("feed")}
                >
                  Feed
                </button>
                <button
                  type="button"
                  className={
                    activePage === "library"
                      ? "btn btn-primary"
                      : "btn btn-secondary"
                  }
                  onClick={() => setActivePage("library")}
                >
                  Minha Estante
                </button>
                <button
                  type="button"
                  className={
                    activePage === "profile"
                      ? "btn btn-primary"
                      : "btn btn-secondary"
                  }
                  onClick={() => setActivePage("profile")}
                >
                  Meu Perfil
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleLogout}
                >
                  Sair
                </button>
                {activePage === "library" && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleOpenCreate}
                  >
                    + Adicionar Livro
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsLoginOpen(true)}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsRegisterOpen(true)}
                >
                  Criar Conta
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {currentUser && activePage === "profile" ? (
          <ProfileView
            currentUser={currentUser}
            books={books}
            onBackToLibrary={() => setActivePage("library")}
          />
        ) : currentUser && activePage === "feed" ? (
          <FeedView
            currentUser={currentUser}
            feedRefreshKey={feedRefreshKey}
            onCreateBook={handleOpenCreate}
            onEditBook={handleOpenEdit}
            onDeleteBook={handleRequestDeleteBook}
            onOpenProfile={() => setActivePage("profile")}
            onOpenLibrary={() => setActivePage("library")}
          />
        ) : !currentUser && activePage === "feed" && !loading ? (
          <div className="empty-state">
            <p className="empty-icon" aria-hidden="true">
              📚
            </p>
            <h2>Entre na sua conta para ver o feed de reviews</h2>
            <p>
              Acompanhe as publicações dos seus amigos adicionados e compartilhe
              suas próprias reviews literárias.
            </p>
            <div
              className="header-actions"
              style={{ justifyContent: "center" }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsLoginOpen(true)}
              >
                Entrar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsRegisterOpen(true)}
              >
                Criar Conta
              </button>
            </div>
          </div>
        ) : (
          <>
            <section className="toolbar" aria-label="Filtros e estatísticas">
          <div className="stats-pills">
            <div className="stat-pill">
              <strong>{books.length}</strong>
              <span>{books.length === 1 ? "livro" : "livros"}</span>
            </div>
            <div className="stat-pill">
              <strong>★ {averageRating}</strong>
              <span>média geral</span>
            </div>
          </div>

          <div className="filters">
            <input
              type="search"
              className="search-input"
              placeholder="Buscar por título, autor ou gênero..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar livros"
            />

            <select
              className="rating-filter"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Filtrar por nota mínima"
            >
              <option value={0}>Todas as notas</option>
              <option value={5}>★ 5 estrelas</option>
              <option value={4}>★ 4+ estrelas</option>
              <option value={3}>★ 3+ estrelas</option>
              <option value={2}>★ 2+ estrelas</option>
              <option value={1}>★ 1+ estrela</option>
            </select>
          </div>
        </section>

        {registerSuccess && (
          <div className="success-banner" role="status">
            <span>{registerSuccess}</span>
            <button
              type="button"
              className="modal-close"
              onClick={() => setRegisterSuccess("")}
              aria-label="Fechar aviso"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchBooks}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {loading ? (
          <div className="empty-state">
            <p className="empty-icon" aria-hidden="true">
              ⏳
            </p>
            <h2>Carregando sua biblioteca...</h2>
            <p>Buscando livros salvos no banco de dados.</p>
          </div>
        ) : !currentUser ? (
          <div className="empty-state">
            <h2>Entre na sua conta para ver seus livros</h2>
            <p>
              Cada leitor possui sua própria estante pessoal. Faça login ou crie
              uma conta para começar.
            </p>
            <div
              className="header-actions"
              style={{ justifyContent: "center" }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsLoginOpen(true)}
              >
                Entrar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsRegisterOpen(true)}
              >
                Criar Conta
              </button>
            </div>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-icon" aria-hidden="true">
              📖
            </p>
            <h2>
              {books.length === 0
                ? "Sua biblioteca ainda está vazia"
                : "Nenhum livro encontrado"}
            </h2>
            <p>
              {books.length === 0
                ? "Adicione seu primeiro livro com capa e nota para começar sua coleção."
                : "Tente ajustar os termos de busca ou o filtro de estrelas."}
            </p>
            {books.length === 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenCreate}
              >
                + Adicionar Primeiro Livro
              </button>
            )}
          </div>
        ) : (
          <section className="books-grid" aria-label="Lista de livros">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onSelect={setSelectedBook}
                onEdit={handleOpenEdit}
                onDelete={handleRequestDeleteBook}
              />
            ))}
          </section>
        )}
          </>
        )}
      </main>

      <BookModal
        key={editingBook ? editingBook.id : isFormOpen ? "new" : "closed"}
        isOpen={isFormOpen}
        initialBook={editingBook}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBook(null);
        }}
        onSave={handleSaveBook}
      />

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onEdit={handleOpenEdit}
        onDelete={handleRequestDeleteBook}
      />

      <ConfirmDeleteModal
        book={bookToDelete}
        isDeleting={isDeleting}
        onCancel={() => setBookToDelete(null)}
        onConfirm={handleConfirmDeleteBook}
      />

      <LoginModal
        key={isLoginOpen ? "login-open" : "login-closed"}
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLogin={handleLoginUser}
      />

      <RegisterModal
        key={isRegisterOpen ? "register-open" : "register-closed"}
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onRegister={handleRegisterUser}
      />
    </div>
  );
}
