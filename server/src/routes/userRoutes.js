import { Router } from 'express';
import { ProfileController } from '../controllers/profileController.js';
import { UserController } from '../controllers/userController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/', UserController.register);
router.get('/perfil', requireAuth, ProfileController.getProfile);
router.post('/amigos', requireAuth, ProfileController.addFriend);
router.delete('/amigos/:amigoId', requireAuth, ProfileController.removeFriend);
router.post(
  '/solicitacoes/:solicitacaoId/aceitar',
  requireAuth,
  ProfileController.acceptFriendRequest,
);
router.delete(
  '/solicitacoes/:solicitacaoId',
  requireAuth,
  ProfileController.removeFriendRequest,
);

export default router;
