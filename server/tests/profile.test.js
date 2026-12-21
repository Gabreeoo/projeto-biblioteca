import assert from 'node:assert/strict';
import process from 'node:process';
import { after, before, describe, it } from 'node:test';

process.env.DB_PATH = ':memory:';

const { default: app } = await import('../src/app.js');
const { initDatabase } = await import('../src/config/database.js');

describe('API Perfil, Amigos e Resenhas', () => {
  let server;
  let baseUrl;
  let userAToken;
  let userBToken;
  let userBId;
  let bookAId;
  let reviewId;

  before(async () => {
    await initDatabase();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const resA = await fetch(`${baseUrl}/api/usuarios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: 'Ana Leitora',
        email: 'ana@exemplo.com',
        senha: 'password123',
      }),
    });
    userAToken = (await resA.json()).accessToken;

    const resB = await fetch(`${baseUrl}/api/usuarios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: 'Bruno Amigo',
        email: 'bruno@exemplo.com',
        senha: 'password123',
      }),
    });
    const dataB = await resB.json();
    userBToken = dataB.accessToken;
    userBId = dataB.user.id;

    const bookRes = await fetch(`${baseUrl}/api/livros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        titulo: 'Grande Sertão: Veredas',
        autor: 'João Guimarães Rosa',
        genero: 'Romance',
        nota: 5,
      }),
    });
    bookAId = (await bookRes.json()).id;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/usuarios/perfil exige autenticação', async () => {
    const res = await fetch(`${baseUrl}/api/usuarios/perfil`);
    assert.equal(res.status, 401);
  });

  it('GET /api/usuarios/perfil retorna dados do usuário, contagem de amigos e resenhas', async () => {
    const res = await fetch(`${baseUrl}/api/usuarios/perfil`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.usuario.nome, 'Ana Leitora');
    assert.equal(body.usuario.email, 'ana@exemplo.com');
    assert.equal(body.amigosCount, 0);
    assert.deepEqual(body.amigos, []);
    assert.deepEqual(body.resenhas, []);
  });

  it('POST /api/usuarios/amigos envia solicitação de amizade que precisa ser aceita pelo destinatário', async () => {
    const selfRes = await fetch(`${baseUrl}/api/usuarios/amigos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({ email: 'ana@exemplo.com' }),
    });
    assert.equal(selfRes.status, 400);

    const notFoundRes = await fetch(`${baseUrl}/api/usuarios/amigos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({ email: 'inexistente@exemplo.com' }),
    });
    assert.equal(notFoundRes.status, 404);

    const addRes = await fetch(`${baseUrl}/api/usuarios/amigos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({ email: 'bruno@exemplo.com' }),
    });
    assert.equal(addRes.status, 201);
    const added = await addRes.json();
    assert.equal(added.status, 'pendente');
    assert.equal(added.solicitacao.nome, 'Bruno Amigo');

    // Solicitação duplicada retorna 409
    const dupRes = await fetch(`${baseUrl}/api/usuarios/amigos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({ email: 'bruno@exemplo.com' }),
    });
    assert.equal(dupRes.status, 409);

    // Bruno vê a solicitação recebida e ainda não são amigos
    const brunoProfileRes = await fetch(`${baseUrl}/api/usuarios/perfil`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    const brunoProfile = await brunoProfileRes.json();
    assert.equal(brunoProfile.amigosCount, 0);
    assert.equal(brunoProfile.solicitacoesRecebidas.length, 1);
    assert.equal(brunoProfile.solicitacoesRecebidas[0].nome, 'Ana Leitora');

    // Bruno aceita a solicitação: ambos viram amigos mútuos
    const acceptRes = await fetch(
      `${baseUrl}/api/usuarios/solicitacoes/${brunoProfile.solicitacoesRecebidas[0].id}/aceitar`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${userBToken}` },
      },
    );
    assert.equal(acceptRes.status, 200);
    const accepted = await acceptRes.json();
    assert.equal(accepted.amigo.nome, 'Ana Leitora');
    assert.equal(accepted.amigosCount, 1);
  });

  it('POST / PUT /api/resenhas cria e atualiza resenha de livro do usuário', async () => {
    const createRes = await fetch(`${baseUrl}/api/resenhas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        livroId: bookAId,
        titulo: 'Obra-prima brasileira',
        conteudo: 'Narrativa envolvente do começo ao fim.',
        nota: 5,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    reviewId = created.id;
    assert.equal(created.livro_titulo, 'Grande Sertão: Veredas');
    assert.equal(created.titulo, 'Obra-prima brasileira');

    const updateRes = await fetch(`${baseUrl}/api/resenhas/${reviewId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        titulo: 'Obra-prima absoluta',
        conteudo: 'Reli e gostei ainda mais.',
        nota: 5,
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.titulo, 'Obra-prima absoluta');

    const otherUserUpdate = await fetch(`${baseUrl}/api/resenhas/${reviewId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({
        titulo: 'Tentativa indevida',
        conteudo: 'Texto',
        nota: 1,
      }),
    });
    assert.equal(otherUserUpdate.status, 404);
  });

  it('GET /api/usuarios/perfil reflete amigos e resenhas cadastrados', async () => {
    const res = await fetch(`${baseUrl}/api/usuarios/perfil`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.amigosCount, 1);
    assert.equal(body.amigos.length, 1);
    assert.equal(body.resenhas.length, 1);
    assert.equal(body.resenhas[0].titulo, 'Obra-prima absoluta');
  });

  it('GET /api/resenhas/feed retorna resenhas do usuário e de amigos adicionados, excluindo não-amigos', async () => {
    const bookBRes = await fetch(`${baseUrl}/api/livros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({
        titulo: 'Capitães da Areia',
        autor: 'Jorge Amado',
        genero: 'Romance',
        nota: 5,
      }),
    });
    const bookB = await bookBRes.json();

    const reviewBRes = await fetch(`${baseUrl}/api/resenhas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({
        livroId: bookB.id,
        titulo: 'Leitura emocionante',
        conteudo: 'Personagens marcantes em Salvador.',
        nota: 5,
      }),
    });
    assert.equal(reviewBRes.status, 201);

    const resC = await fetch(`${baseUrl}/api/usuarios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: 'Carla Desconhecida',
        email: 'carla@exemplo.com',
        senha: 'password123',
      }),
    });
    const userCToken = (await resC.json()).accessToken;

    const bookCRes = await fetch(`${baseUrl}/api/livros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userCToken}`,
      },
      body: JSON.stringify({
        titulo: 'Livro Secreto',
        autor: 'Autor C',
        nota: 4,
      }),
    });
    const bookC = await bookCRes.json();

    await fetch(`${baseUrl}/api/resenhas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userCToken}`,
      },
      body: JSON.stringify({
        livroId: bookC.id,
        titulo: 'Não deve aparecer no feed da Ana',
        conteudo: 'Resenha de quem não é amigo.',
        nota: 4,
      }),
    });

    const feedARes = await fetch(`${baseUrl}/api/resenhas/feed`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(feedARes.status, 200);
    const feedA = await feedARes.json();
    assert.equal(feedA.length, 2);
    const titlesA = feedA.map((item) => item.titulo);
    assert.ok(titlesA.includes('Obra-prima absoluta'));
    assert.ok(titlesA.includes('Leitura emocionante'));
    assert.ok(!titlesA.includes('Não deve aparecer no feed da Ana'));
    assert.ok(feedA.every((item) => typeof item.autor_nome === 'string' && item.autor_nome.length > 0));

    // Como Bruno aceitou a solicitação de Ana, ambos veem as publicações um do outro
    const feedBRes = await fetch(`${baseUrl}/api/resenhas/feed`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(feedBRes.status, 200);
    const feedB = await feedBRes.json();
    assert.equal(feedB.length, 2);

    const booksFeedARes = await fetch(`${baseUrl}/api/livros/feed`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(booksFeedARes.status, 200);
    const booksFeedA = await booksFeedARes.json();
    const bookTitlesA = booksFeedA.map((item) => item.titulo);
    assert.ok(bookTitlesA.includes('Grande Sertão: Veredas'));
    assert.ok(bookTitlesA.includes('Capitães da Areia'));
    assert.ok(!bookTitlesA.includes('Livro Secreto'));
    assert.ok(
      booksFeedA.every(
        (item) =>
          typeof item.usuario_nome === 'string' &&
          item.usuario_nome.length > 0 &&
          typeof item.nota === 'number',
      ),
    );

    const booksFeedBRes = await fetch(`${baseUrl}/api/livros/feed`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(booksFeedBRes.status, 200);
    const booksFeedB = await booksFeedBRes.json();
    const bookTitlesB = booksFeedB.map((item) => item.titulo);
    assert.ok(bookTitlesB.includes('Grande Sertão: Veredas'));
    assert.ok(bookTitlesB.includes('Capitães da Areia'));
    assert.ok(!bookTitlesB.includes('Livro Secreto'));
  });

  it('DELETE /api/usuarios/amigos/:amigoId e DELETE /api/resenhas/:id removem registros', async () => {
    const delFriendRes = await fetch(`${baseUrl}/api/usuarios/amigos/${userBId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(delFriendRes.status, 200);
    const delFriendBody = await delFriendRes.json();
    assert.equal(delFriendBody.amigosCount, 0);

    const delReviewRes = await fetch(`${baseUrl}/api/resenhas/${reviewId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(delReviewRes.status, 200);
  });
});
