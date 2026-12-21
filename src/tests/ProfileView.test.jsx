import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as profileApi from '../services/profileApi';
import { ProfileView } from '../views/ProfileView';

vi.mock('../services/profileApi');

const mockUser = {
  id: 1,
  nome: 'Maria Silva',
  email: 'maria@exemplo.com',
  created_at: '2026-01-15T10:00:00.000Z',
};

const mockBooks = [
  {
    id: 10,
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    genero: 'Romance',
    nota: 5,
    capa: '',
    sinopse: 'A ambiguidade de Capitu prende do início ao fim.',
  },
  {
    id: 11,
    titulo: '1984',
    autor: 'George Orwell',
    genero: 'Distopia',
    nota: 4,
    capa: '',
    sinopse: '',
  },
];

const initialProfile = {
  usuario: mockUser,
  amigosCount: 2,
  amigos: [
    { id: 2, nome: 'João Souza', email: 'joao@exemplo.com' },
    { id: 3, nome: 'Carla Dias', email: 'carla@exemplo.com' },
  ],
};

describe('ProfileView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    profileApi.getProfile.mockResolvedValue(initialProfile);
  });

  it('exibe usuário, quantidade de amigos e livros da estante com notas e anotações', async () => {
    render(<ProfileView currentUser={mockUser} books={mockBooks} />);

    expect(await screen.findByRole('heading', { name: 'Maria Silva' })).toBeInTheDocument();
    expect(screen.getByText('maria@exemplo.com')).toBeInTheDocument();
    expect(screen.getByTestId('friends-count')).toHaveTextContent('2');
    expect(screen.getByTestId('books-reviews-count')).toHaveTextContent('2');
    expect(screen.getByText('2 amigos conectados')).toBeInTheDocument();
    expect(screen.getByText('João Souza')).toBeInTheDocument();
    expect(screen.getByText('Carla Dias')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Dom Casmurro' })).toBeInTheDocument();
    expect(screen.getByText('5 de 5 estrelas')).toBeInTheDocument();
    expect(
      screen.getByText('A ambiguidade de Capitu prende do início ao fim.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: '1984' })).toBeInTheDocument();
    expect(screen.getByText('4 de 5 estrelas')).toBeInTheDocument();
    expect(
      screen.getByText('Nenhuma anotação adicionada para este livro.'),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: '+ Nova Resenha' }),
    ).not.toBeInTheDocument();
  });

  it('envia solicitação de amizade, aceita solicitação recebida e remove amigo', async () => {
    const user = userEvent.setup();
    profileApi.getProfile.mockResolvedValueOnce({
      ...initialProfile,
      solicitacoesRecebidas: [
        { id: 99, remetente_id: 5, nome: 'Lucas Mendes', email: 'lucas@exemplo.com' },
      ],
      solicitacoesEnviadas: [],
    });
    profileApi.addFriend.mockResolvedValueOnce({
      status: 'pendente',
      solicitacao: { id: 100, destinatario_id: 4, nome: 'Pedro Lima', email: 'pedro@exemplo.com' },
    });
    profileApi.acceptFriendRequest.mockResolvedValueOnce({
      amigo: { id: 5, nome: 'Lucas Mendes', email: 'lucas@exemplo.com' },
      amigosCount: 3,
    });
    profileApi.removeFriend.mockResolvedValueOnce({
      removed: true,
      amigosCount: 2,
    });

    render(<ProfileView currentUser={mockUser} books={mockBooks} />);
    await screen.findByRole('heading', { name: 'Maria Silva' });

    // Aceita solicitação recebida de Lucas Mendes
    expect(await screen.findByText('Lucas Mendes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aceitar' }));
    expect(screen.getByTestId('friends-count')).toHaveTextContent('3');
    expect(
      screen.getByText('Você e Lucas Mendes agora são amigos!'),
    ).toBeInTheDocument();

    // Envia nova solicitação para Pedro Lima (fica pendente, sem incrementar amigos ainda)
    await user.type(screen.getByLabelText('E-mail do amigo'), 'pedro@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(
      await screen.findByText('Solicitação de amizade enviada para Pedro Lima!'),
    ).toBeInTheDocument();
    expect(screen.getByText('Pedro Lima')).toBeInTheDocument();
    expect(screen.getByTestId('friends-count')).toHaveTextContent('3');

    // Remove o amigo Lucas Mendes
    const removeButtons = screen.getAllByRole('button', { name: 'Remover' });
    await user.click(removeButtons[0]);

    await waitFor(() => {
      expect(screen.queryByText('Lucas Mendes')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('friends-count')).toHaveTextContent('2');
  });
});
