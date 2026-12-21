import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as booksApi from '../services/booksApi';
import * as profileApi from '../services/profileApi';
import * as usersApi from '../services/usersApi';
import App from '../App';
import { FeedView } from '../views/FeedView';

vi.mock('../services/booksApi');
vi.mock('../services/profileApi');
vi.mock('../services/usersApi');

const mockUser = {
  id: 1,
  nome: 'Maria Silva',
  email: 'maria@exemplo.com',
};

const mockFeedBooks = [
  {
    id: 20,
    usuario_id: 2,
    usuario_nome: 'João Souza',
    usuario_email: 'joao@exemplo.com',
    titulo: 'Capitães da Areia',
    autor: 'Jorge Amado',
    genero: 'Romance',
    nota: 5,
    capa: '',
    sinopse: 'História emocionante do início ao fim.',
    created_at: '2026-12-21T10:00:00.000Z',
  },
  {
    id: 10,
    usuario_id: 1,
    usuario_nome: 'Maria Silva',
    usuario_email: 'maria@exemplo.com',
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    genero: 'Romance',
    nota: 4,
    capa: '',
    sinopse: 'Leitura obrigatória com final brilhante.',
    created_at: '2026-12-20T15:00:00.000Z',
  },
];

describe('FeedView e página principal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    booksApi.getFeedBooks.mockResolvedValue(mockFeedBooks);
    profileApi.getProfile.mockResolvedValue({
      usuario: mockUser,
      amigosCount: 1,
      amigos: [{ id: 2, nome: 'João Souza', email: 'joao@exemplo.com' }],
      resenhas: [],
    });
  });

  it('App exibe o feed com Resenhas e Anotações de amigos e do próprio perfil como página principal', async () => {
    usersApi.refreshSession.mockResolvedValueOnce({
      user: mockUser,
      accessToken: 'token-123',
    });
    booksApi.getBooks.mockResolvedValueOnce([mockFeedBooks[1]]);

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Capitães da Areia' }),
    ).toBeInTheDocument();
    expect(screen.getByText('História emocionante do início ao fim.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
    expect(screen.getByText('Leitura obrigatória com final brilhante.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Feed' })).toHaveClass('btn-primary');
  });

  it('exibe publicações de amigos e próprias, permitindo filtrar por perfil', async () => {
    const user = userEvent.setup();
    const onEditBook = vi.fn();
    const onDeleteBook = vi.fn();

    render(
      <FeedView
        currentUser={mockUser}
        onEditBook={onEditBook}
        onDeleteBook={onDeleteBook}
      />,
    );

    expect(
      await screen.findByRole('heading', { name: 'Capitães da Areia' }),
    ).toBeInTheDocument();
    expect(screen.getByText('5 de 5 estrelas')).toBeInTheDocument();
    expect(screen.getByText('4 de 5 estrelas')).toBeInTheDocument();

    // Apenas o post próprio possui ações de Editar e Excluir
    expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Excluir' })).toHaveLength(1);

    // Filtra pelo amigo João Souza na barra de stories
    await user.click(screen.getByRole('button', { name: 'João Souza' }));
    expect(screen.getByRole('heading', { name: 'Capitães da Areia' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dom Casmurro' })).not.toBeInTheDocument();

    // Volta para Todos
    await user.click(screen.getByRole('button', { name: 'Todos' }));
    expect(screen.getByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
  });

  it('permite publicar uma nova review pelo BookModal a partir do feed', async () => {
    const user = userEvent.setup();
    usersApi.refreshSession.mockResolvedValueOnce({
      user: mockUser,
      accessToken: 'token-123',
    });
    booksApi.getBooks.mockResolvedValueOnce([]);
    booksApi.getFeedBooks
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 30,
          usuario_id: 1,
          usuario_nome: 'Maria Silva',
          titulo: 'Vidas Secas',
          autor: 'Graciliano Ramos',
          genero: 'Romance',
          nota: 5,
          capa: '',
          sinopse: 'Retrato marcante do sertão.',
          created_at: '2026-12-21T11:00:00.000Z',
        },
      ]);
    booksApi.createBook.mockResolvedValueOnce({
      id: 30,
      usuario_id: 1,
      titulo: 'Vidas Secas',
      autor: 'Graciliano Ramos',
      genero: 'Romance',
      nota: 5,
      capa: '',
      sinopse: 'Retrato marcante do sertão.',
    });

    render(<App />);
    await screen.findByText('Nenhuma review no feed ainda');

    await user.click(screen.getByRole('button', { name: '+ Nova Review' }));
    await user.type(screen.getByLabelText(/Título/i), 'Vidas Secas');
    await user.type(screen.getByLabelText(/Autor/i), 'Graciliano Ramos');
    await user.type(
      screen.getByLabelText(/Sinopse/i),
      'Retrato marcante do sertão.',
    );
    await user.click(screen.getByRole('button', { name: 'Criar Livro' }));

    await waitFor(() => {
      expect(booksApi.createBook).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText('Retrato marcante do sertão.'),
    ).toBeInTheDocument();
  });
});
