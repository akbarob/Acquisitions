import { register, signIn, signOut } from '#controllers/auth.controller.js';
import express from 'express';
import { withArcjetRouteProtection } from '#utils/withArcjetRouteProtection.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', withArcjetRouteProtection(signIn));
router.post('/logout', withArcjetRouteProtection(signOut));
export default router;
