import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { User } from '../models.js';
import { currentMonth, fail, idSchema, schema } from '../domain.js';

const day = 86_400;
const cookie = 'spendly_session';
const dummyHash = await bcrypt.hash('not-an-account-password', 12);

function profile(user) {
  const { currency, carryForward, timezone, theme } = user.settings;
  return { id: user.id, name: user.name, email: user.email, settings: { currency, carryForward, timezone, theme } };
}

export function authRoutes(config) {
  const auth = Router();
  const settings = Router();
  const cookieOptions = {
    httpOnly: true, secure: config.production, sameSite: 'lax', path: '/api',
  };
  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' } });

  function signIn(res, user, remember) {
    const expiresIn = remember ? 30 * day : day;
    const token = jwt.sign({ version: user.sessionVersion, remember }, config.secret, {
      algorithm: 'HS256', subject: user.id, issuer: 'spendly', expiresIn,
    });
    res.cookie(cookie, token, { ...cookieOptions, ...(remember && { maxAge: expiresIn * 1000 }) });
  }

  async function requireUser(req, _res, next) {
    let payload;
    try {
      payload = jwt.verify(req.cookies[cookie], config.secret, { algorithms: ['HS256'], issuer: 'spendly' });
    } catch {
      fail(401, 'Please sign in to continue');
    }
    if (!idSchema.safeParse(payload.sub).success) fail(401, 'Please sign in to continue');
    const user = await User.findById(payload.sub);
    if (!user || user.sessionVersion !== payload.version) fail(401, 'Please sign in to continue');
    req.user = user;
    req.session = payload;
    next();
  }

  auth.post('/register', limit, async (req, res) => {
    const { name, email, password } = schema.register.parse(req.body);
    if (await User.exists({ email })) fail(409, 'This email already has an account');
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    signIn(res, user, false);
    res.status(201).json(profile(user));
  });

  auth.post('/login', limit, async (req, res) => {
    const { email, password, remember } = schema.login.parse(req.body);
    const user = await User.findOne({ email }).select('+password');
    if (!(await bcrypt.compare(password, user?.password || dummyHash)) || !user) fail(401, 'Email or password is incorrect');
    signIn(res, user, remember);
    res.json(profile(user));
  });

  auth.post('/logout', (_req, res) => res.clearCookie(cookie, cookieOptions).sendStatus(204));
  auth.get('/me', requireUser, (req, res) => res.json(profile(req.user)));

  settings.patch('/settings', async (req, res) => {
    const { carryForward, theme } = schema.settings.parse(req.body);
    const set = {};
    if (theme !== undefined) set['settings.theme'] = theme;
    if (carryForward !== undefined) {
      set['settings.carryForward'] = carryForward;
      const month = currentMonth();
      const user = await User.findByIdAndUpdate(req.user.id, [{
        $set: { ...set, 'settings.carryHistory': {
          $concatArrays: [
            { $filter: {
              input: { $ifNull: ['$settings.carryHistory', []] }, as: 'entry',
              cond: { $ne: ['$$entry.month', month] },
            } },
            [{ month, value: carryForward }],
          ],
        } },
      }], { returnDocument: 'after', updatePipeline: true });
      return res.json(profile(user));
    }
    const user = theme === undefined ? req.user : await User.findByIdAndUpdate(req.user.id, { $set: set }, { returnDocument: 'after' });
    res.json(profile(user));
  });

  settings.patch('/password', limit, async (req, res) => {
    const { currentPassword, password } = schema.password.parse(req.body);
    const previous = await User.findById(req.user.id).select('+password');
    if (!(await bcrypt.compare(currentPassword, previous.password))) fail(400, 'Current password is incorrect');
    const user = await User.findOneAndUpdate({
      _id: req.user._id, sessionVersion: req.session.version,
    }, { $set: { password: await bcrypt.hash(password, 12) }, $inc: { sessionVersion: 1 } }, { returnDocument: 'after' });
    if (!user) fail(409, 'Your session changed. Sign in and try again');
    signIn(res, user, req.session.remember);
    res.sendStatus(204);
  });

  return { auth, settings, requireUser };
}
