import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as booksApi from '../services/booksApi';
import * as usersApi from '../services/usersApi';
import { LibraryView } from '../views/LibraryView';

vi.mock('../services/booksApi');
vi.mock('../services/usersApi');

const mockUser = {
  id: 1,
  nome: 'Maria Silva',
  email: 'maria@exemplo.com',
};

const mockBooks = [
  {
    id: 1,
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    genero: 'Romance',
    nota: 5,
    capa: '',
    sinopse: 'Clássico brasileiro',
  },
  {
    id: 2,
    titulo: '1984',
    autor: 'George Orwell',
    genero: 'Distopia',
    nota: 3,
    capa: '',
    sinopse: 'Grande Irmão',
  },
];

describe('LibraryView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    usersApi.refreshSession.mockResolvedValue({
      user: mockUser,
      accessToken: 'token-123',
    });
  });

  it('carrega e exibe os livros do usuário restaurado via refresh token', async () => {
    booksApi.getBooks.mockResolvedValueOnce(mockBooks);
    render(<LibraryView />);

    expect(await screen.findByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1984' })).toBeInTheDocument();
    expect(screen.getByText('★ 4.0')).toBeInTheDocument();
    expect(screen.getByText('Olá, Maria Silva')).toBeInTheDocument();
  });

  it('exibe tela de login e não carrega livros quando não há refresh token válido', async () => {
    usersApi.refreshSession.mockResolvedValueOnce(null);
    render(<LibraryView />);

    expect(
      await screen.findByRole('heading', {
        name: 'Entre na sua conta para ver seus livros',
      }),
    ).toBeInTheDocument();
    expect(booksApi.getBooks).not.toHaveBeenCalled();
  });

  it('filtra livros por busca e por nota mínima', async () => {
    const user = userEvent.setup();
    booksApi.getBooks.mockResolvedValueOnce(mockBooks);
    render(<LibraryView />);

    await screen.findByRole('heading', { name: 'Dom Casmurro' });

    await user.type(screen.getByLabelText('Buscar livros'), 'Orwell');
    expect(screen.queryByRole('heading', { name: 'Dom Casmurro' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1984' })).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Buscar livros'));
    await user.selectOptions(screen.getByLabelText('Filtrar por nota mínima'), '5');
    expect(screen.getByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '1984' })).not.toBeInTheDocument();
  });

  it('cria um novo livro pela interface e atualiza a lista', async () => {
    const user = userEvent.setup();
    booksApi.getBooks.mockResolvedValueOnce([]);
    booksApi.createBook.mockResolvedValueOnce({
      id: 3,
      titulo: 'Vidas Secas',
      autor: 'Graciliano Ramos',
      genero: 'Romance',
      nota: 5,
      capa: '',
      sinopse: '',
    });

    render(<LibraryView />);
    await screen.findByText('Sua biblioteca ainda está vazia');

    await user.click(screen.getByRole('button', { name: '+ Adicionar Livro' }));
    await user.type(screen.getByLabelText(/Título/i), 'Vidas Secas');
    await user.type(screen.getByLabelText(/Autor/i), 'Graciliano Ramos');
    await user.click(screen.getByRole('button', { name: 'Criar Livro' }));

    await waitFor(() => {
      expect(booksApi.createBook).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole('heading', { name: 'Vidas Secas' })).toBeInTheDocument();
  });

  it('exibe banner de erro quando a API falha ao carregar', async () => {
    booksApi.getBooks.mockRejectedValueOnce(new Error('Servidor offline'));
    render(<LibraryView />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor offline');
  });

  it('cadastra uma nova conta pela interface e exibe boas-vindas', async () => {
    const user = userEvent.setup();
    usersApi.refreshSession.mockResolvedValueOnce(null);
    booksApi.getBooks.mockResolvedValueOnce([]);
    usersApi.registerUser.mockResolvedValueOnce({
      user: {
        id: 2,
        nome: 'João Souza',
        email: 'joao@exemplo.com',
      },
      accessToken: 'token-joao',
    });

    render(<LibraryView />);
    await screen.findByRole('heading', {
      name: 'Entre na sua conta para ver seus livros',
    });

    await user.click(screen.getAllByRole('button', { name: 'Criar Conta' })[0]);
    await user.type(screen.getByLabelText('Nome'), 'João Souza');
    await user.type(screen.getByLabelText('E-mail'), 'joao@exemplo.com');
    await user.type(screen.getByLabelText('Senha'), 'senha123');
    await user.click(screen.getByRole('button', { name: 'Cadastrar' }));

    await waitFor(() => {
      expect(usersApi.registerUser).toHaveBeenCalledWith({
        nome: 'João Souza',
        email: 'joao@exemplo.com',
        senha: 'senha123',
      });
    });

    expect(await screen.findByText('Olá, João Souza')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Conta criada com sucesso! Bem-vindo(a), João Souza.',
    );
  });

  it('faz login pela interface e carrega os livros do usuário', async () => {
    const user = userEvent.setup();
    usersApi.refreshSession.mockResolvedValueOnce(null);
    usersApi.loginUser.mockResolvedValueOnce({
      user: mockUser,
      accessToken: 'token-login',
    });
    booksApi.getBooks.mockResolvedValueOnce(mockBooks);

    render(<LibraryView />);
    await screen.findByRole('heading', {
      name: 'Entre na sua conta para ver seus livros',
    });

    await user.click(screen.getAllByRole('button', { name: 'Entrar' })[0]);
    await user.type(screen.getByLabelText('E-mail'), 'maria@exemplo.com');
    await user.type(screen.getByLabelText('Senha'), 'segredo123');
    const submitButtons = screen.getAllByRole('button', { name: 'Entrar' });
    await user.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(usersApi.loginUser).toHaveBeenCalledWith({
        email: 'maria@exemplo.com',
        senha: 'segredo123',
      });
    });

    expect(await screen.findByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
  });

  it('alterna o modo noturno com o botão on/off e persiste no localStorage', async () => {
    const user = userEvent.setup();
    booksApi.getBooks.mockResolvedValueOnce([]);
    render(<LibraryView />);

    const toggle = await screen.findByRole('switch', { name: 'Modo noturno' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(toggle).toHaveAttribute('title', 'Ativar modo noturno');
    expect(toggle).toHaveTextContent('☀️');
    expect(toggle).not.toHaveClass('is-on');
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveAttribute('title', 'Desativar modo noturno');
    expect(toggle).toHaveTextContent('🌙');
    expect(toggle).toHaveClass('is-on');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('biblioteca_theme')).toBe('dark');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(toggle).toHaveAttribute('title', 'Ativar modo noturno');
    expect(toggle).toHaveTextContent('☀️');
    expect(toggle).not.toHaveClass('is-on');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('biblioteca_theme')).toBe('light');
  });
});
