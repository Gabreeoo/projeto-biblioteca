import { API_BASE_URL, authorizedRequest } from "./apiClient";

const USERS_API_URL =
  import.meta.env.VITE_USERS_API_URL || `${API_BASE_URL}/usuarios`;
const REVIEWS_API_URL =
  import.meta.env.VITE_REVIEWS_API_URL || `${API_BASE_URL}/resenhas`;

export function getProfile() {
  return authorizedRequest(`${USERS_API_URL}/perfil`);
}

export function getFeedReviews() {
  return authorizedRequest(`${REVIEWS_API_URL}/feed`);
}

export function addFriend(email) {
  return authorizedRequest(`${USERS_API_URL}/amigos`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function removeFriend(amigoId) {
  return authorizedRequest(`${USERS_API_URL}/amigos/${amigoId}`, {
    method: "DELETE",
  });
}

export function acceptFriendRequest(solicitacaoId) {
  return authorizedRequest(
    `${USERS_API_URL}/solicitacoes/${solicitacaoId}/aceitar`,
    {
      method: "POST",
    },
  );
}

export function declineFriendRequest(solicitacaoId) {
  return authorizedRequest(`${USERS_API_URL}/solicitacoes/${solicitacaoId}`, {
    method: "DELETE",
  });
}

export function createReview(reviewData) {
  return authorizedRequest(REVIEWS_API_URL, {
    method: "POST",
    body: JSON.stringify(reviewData),
  });
}

export function updateReview(id, reviewData) {
  return authorizedRequest(`${REVIEWS_API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(reviewData),
  });
}

export function deleteReview(id) {
  return authorizedRequest(`${REVIEWS_API_URL}/${id}`, {
    method: "DELETE",
  });
}
